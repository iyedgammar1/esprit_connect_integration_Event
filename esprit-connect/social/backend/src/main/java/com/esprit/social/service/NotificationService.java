package com.esprit.social.service;

import com.esprit.social.dto.response.NotificationResponse;
import com.esprit.social.entity.Notification;
import com.esprit.social.entity.Post;
import com.esprit.social.entity.User;
import com.esprit.social.repository.NotificationRepository;
import com.esprit.social.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    private static final Pattern MENTION_PATTERN = Pattern.compile("@(\\w+)");

    public void notifyReaction(User actor, Post post) {
        if (actor.getId().equals(post.getAuthor().getId())) return;
        Notification n = Notification.builder()
                .recipient(post.getAuthor())
                .type(Notification.NotificationType.LIKE)
                .postId(post.getId())
                .actorName(actor.getFullName())
                .build();
        notificationRepository.save(n);
    }

    public void notifyComment(User actor, Post post) {
        if (actor.getId().equals(post.getAuthor().getId())) return;
        Notification n = Notification.builder()
                .recipient(post.getAuthor())
                .type(Notification.NotificationType.COMMENT)
                .postId(post.getId())
                .actorName(actor.getFullName())
                .build();
        notificationRepository.save(n);
    }

    public void notifyFollow(User follower, User target) {
        if (follower.getId().equals(target.getId())) return;
        Notification n = Notification.builder()
                .recipient(target)
                .type(Notification.NotificationType.FOLLOW)
                .actorName(follower.getFullName())
                .build();
        notificationRepository.save(n);
    }

    public void notifyPollVote(User voter, Post post) {
        if (voter.getId().equals(post.getAuthor().getId())) return;
        Notification n = Notification.builder()
                .recipient(post.getAuthor())
                .type(Notification.NotificationType.POLL_VOTE)
                .postId(post.getId())
                .actorName(voter.getFullName())
                .build();
        notificationRepository.save(n);
    }

    public void notifyMentions(User actor, Post post, String content) {
        Matcher m = MENTION_PATTERN.matcher(content);
        while (m.find()) {
            String word = m.group(1).toLowerCase();
            userRepository.findByFullNameStartingWithIgnoreCase(word).stream()
                    .filter(u -> !u.getId().equals(actor.getId()))
                    .forEach(mentioned -> {
                        Notification n = Notification.builder()
                                .recipient(mentioned)
                                .type(Notification.NotificationType.MENTION)
                                .postId(post.getId())
                                .actorName(actor.getFullName())
                                .build();
                        notificationRepository.save(n);
                    });
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getMyNotifications(Long userId, int page) {
        Page<Notification> result = notificationRepository
                .findByRecipientIdOrderByCreatedAtDesc(userId, PageRequest.of(page, 20));
        return result.getContent().stream().map(NotificationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getUnreadCount(Long userId) {
        long count = notificationRepository.countByRecipientIdAndReadFalse(userId);
        return Map.of("count", count);
    }

    public void markAllRead(Long userId) {
        notificationRepository.markAllReadByUser(userId);
    }

    public void delete(Long userId, Long notifId) {
        notificationRepository.findById(notifId).ifPresent(n -> {
            if (n.getRecipient().getId().equals(userId)) notificationRepository.delete(n);
        });
    }
}
