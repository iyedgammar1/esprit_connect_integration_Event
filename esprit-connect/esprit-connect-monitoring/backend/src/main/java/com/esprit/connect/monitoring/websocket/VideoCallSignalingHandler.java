package com.esprit.connect.monitoring.websocket;

import com.esprit.connect.monitoring.dto.VideoCallSignalingMessage;
import com.esprit.connect.monitoring.enums.PresenceStatus;
import com.esprit.connect.monitoring.service.PresenceService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.PongMessage;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.Map;

@Component
public class VideoCallSignalingHandler extends TextWebSocketHandler {
    private final VideoCallSignalingSessionRegistry registry;
    private final ObjectMapper objectMapper;
    private final PresenceService presenceService;
    private final long idleTimeoutMillis;

    public VideoCallSignalingHandler(VideoCallSignalingSessionRegistry registry,
                                     ObjectMapper objectMapper,
                                     PresenceService presenceService,
                                     @Value("${app.websocket.idle-timeout-seconds:90}") long idleTimeoutSeconds) {
        this.registry = registry;
        this.objectMapper = objectMapper;
        this.presenceService = presenceService;
        this.idleTimeoutMillis = Math.max(15, idleTimeoutSeconds) * 1000;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        Long userId = extractUserId(session);
        if (userId == null) {
            closeQuietly(session);
            return;
        }
        session.getAttributes().put("userId", userId);
        registry.register(userId, session);
        updateAndBroadcastPresence(userId, PresenceStatus.ONLINE);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        try {
            registry.touch(session);
            JsonNode root = objectMapper.readTree(message.getPayload());
            String type = root.path("type").asText("");
            if ("HEARTBEAT".equals(type)) {
                return;
            }
            if ("PRESENCE_UPDATE".equals(type)) {
                Long userId = (Long) session.getAttributes().get("userId");
                PresenceStatus status = parsePresenceStatus(root.path("payload").path("status").asText(null));
                updateAndBroadcastPresence(userId, status);
                return;
            }

            VideoCallSignalingMessage signalingMessage = objectMapper.readValue(message.getPayload(), VideoCallSignalingMessage.class);
            if (signalingMessage.toUserId() == null) {
                return;
            }
            boolean queueIfOffline = !type.startsWith("TYPING_");
            registry.sendToUser(signalingMessage.toUserId(), message.getPayload(), queueIfOffline);
        } catch (Exception ignored) {
            // Ignore malformed payloads in the test signaling channel.
        }
    }

    @Override
    public void handlePongMessage(WebSocketSession session, PongMessage message) {
        registry.touch(session);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Long userId = (Long) session.getAttributes().get("userId");
        if (registry.unregister(session)) {
            updateAndBroadcastPresence(userId, PresenceStatus.OFFLINE);
        }
    }

    @Scheduled(fixedDelayString = "${app.websocket.heartbeat-interval-millis:25000}")
    public void heartbeat() {
        registry.pingAndPruneIdle(idleTimeoutMillis)
                .forEach(userId -> updateAndBroadcastPresence(userId, PresenceStatus.OFFLINE));
    }

    private void updateAndBroadcastPresence(Long userId, PresenceStatus status) {
        if (userId == null || status == null || !presenceService.updatePresence(userId, status)) {
            return;
        }
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "type", "PRESENCE_UPDATE",
                    "fromUserId", userId,
                    "payload", Map.of(
                            "userId", userId,
                            "status", status.name()
                    )
            ));
            registry.broadcast(payload);
        } catch (Exception ignored) {
        }
    }

    private PresenceStatus parsePresenceStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return PresenceStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private Long extractUserId(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri == null) {
            return null;
        }
        Map<String, String> params = UriComponentsBuilder.fromUri(uri).build().getQueryParams().toSingleValueMap();
        String raw = params.get("userId");
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            long userId = Long.parseLong(raw.trim());
            return userId > 0 ? userId : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private void closeQuietly(WebSocketSession session) {
        try {
            session.close(CloseStatus.BAD_DATA);
        } catch (Exception ignored) {
        }
    }
}
