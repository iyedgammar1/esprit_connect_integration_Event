package com.esprit.connect.monitoring.websocket;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.PingMessage;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class VideoCallSignalingSessionRegistry {
    private static final String LAST_SEEN_AT_ATTRIBUTE = "lastSeenAt";

    private final Map<Long, CopyOnWriteArraySet<WebSocketSession>> sessionsByUserId = new ConcurrentHashMap<>();
    private final Map<Long, CopyOnWriteArrayList<String>> pendingByUserId = new ConcurrentHashMap<>();

    public void register(Long userId, WebSocketSession session) {
        touch(session);
        sessionsByUserId.computeIfAbsent(userId, ignored -> new CopyOnWriteArraySet<>()).add(session);
        flushPending(userId, session);
    }

    public void touch(WebSocketSession session) {
        if (session != null) {
            session.getAttributes().put(LAST_SEEN_AT_ATTRIBUTE, System.currentTimeMillis());
        }
    }

    public boolean unregister(WebSocketSession session) {
        Long userId = (Long) session.getAttributes().get("userId");
        if (userId == null) {
            return false;
        }
        CopyOnWriteArraySet<WebSocketSession> sessions = sessionsByUserId.get(userId);
        if (sessions == null) {
            return false;
        }
        sessions.removeIf(existing -> existing.getId().equals(session.getId()) || !existing.isOpen());
        if (!sessions.isEmpty()) {
            return false;
        }
        sessionsByUserId.remove(userId);
        return true;
    }

    public boolean sendToUser(Long userId, String payload) {
        return sendToUser(userId, payload, true);
    }

    public boolean sendToUser(Long userId, String payload, boolean queueIfOffline) {
        CopyOnWriteArraySet<WebSocketSession> sessions = sessionsByUserId.get(userId);
        if (sessions == null || sessions.isEmpty()) {
            queue(userId, payload, queueIfOffline);
            return false;
        }
        boolean sent = false;
        for (WebSocketSession session : sessions) {
            sent = send(session, payload) || sent;
        }
        if (!sent) {
            queue(userId, payload, queueIfOffline);
        }
        return sent;
    }

    public void broadcast(String payload) {
        sessionsByUserId.values().forEach(sessions ->
                sessions.forEach(session -> send(session, payload))
        );
    }

    public List<String> drainPending(Long userId) {
        CopyOnWriteArrayList<String> pending = pendingByUserId.remove(userId);
        return pending == null ? List.of() : List.copyOf(pending);
    }

    public List<Long> pingAndPruneIdle(long idleTimeoutMillis) {
        long staleBefore = System.currentTimeMillis() - idleTimeoutMillis;
        List<Long> disconnectedUsers = new ArrayList<>();

        sessionsByUserId.forEach((userId, sessions) -> {
            sessions.removeIf(session -> shouldPrune(session, staleBefore));
            for (WebSocketSession session : sessions) {
                try {
                    session.sendMessage(new PingMessage());
                } catch (IOException ex) {
                    closeQuietly(session);
                    sessions.remove(session);
                }
            }
            if (sessions.isEmpty() && sessionsByUserId.remove(userId, sessions)) {
                disconnectedUsers.add(userId);
            }
        });

        return disconnectedUsers;
    }

    private boolean send(WebSocketSession session, String payload) {
        if (session == null || !session.isOpen()) {
            return false;
        }
        try {
            session.sendMessage(new TextMessage(payload));
            return true;
        } catch (IOException ex) {
            return false;
        }
    }

    private void queue(Long userId, String payload, boolean queueIfOffline) {
        if (!queueIfOffline) {
            return;
        }
        pendingByUserId.computeIfAbsent(userId, ignored -> new CopyOnWriteArrayList<>()).add(payload);
    }

    private void flushPending(Long userId, WebSocketSession session) {
        CopyOnWriteArrayList<String> pending = pendingByUserId.remove(userId);
        if (pending == null || pending.isEmpty()) {
            return;
        }
        for (String payload : pending) {
            try {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(payload));
                }
            } catch (IOException ignored) {
                pendingByUserId.computeIfAbsent(userId, ignoredKey -> new CopyOnWriteArrayList<>()).add(payload);
            }
        }
    }

    private boolean shouldPrune(WebSocketSession session, long staleBefore) {
        if (session == null || !session.isOpen()) {
            return true;
        }
        Object lastSeenAt = session.getAttributes().get(LAST_SEEN_AT_ATTRIBUTE);
        if (lastSeenAt instanceof Long timestamp && timestamp < staleBefore) {
            closeQuietly(session);
            return true;
        }
        return false;
    }

    private void closeQuietly(WebSocketSession session) {
        try {
            if (session != null && session.isOpen()) {
                session.close(CloseStatus.SESSION_NOT_RELIABLE);
            }
        } catch (IOException ignored) {
        }
    }
}
