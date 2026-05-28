package com.espritconnect.modules.notification.service;

import com.espritconnect.modules.auth.entity.User;
import com.espritconnect.modules.auth.repository.UserRepository;
import com.espritconnect.modules.notification.dto.request.UpdatePreferencesRequest;
import com.espritconnect.modules.notification.dto.response.NotificationPreferenceResponse;
import com.espritconnect.modules.notification.dto.response.NotificationResponse;
import com.espritconnect.modules.notification.entity.Notification;
import com.espritconnect.modules.notification.entity.NotificationPreference;
import com.espritconnect.modules.notification.entity.enums.NotificationChannel;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import com.espritconnect.modules.notification.repository.NotificationPreferenceRepository;
import com.espritconnect.modules.notification.repository.NotificationRepository;
import com.espritconnect.shared.exception.BusinessException;
import com.espritconnect.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Override
    @Transactional
    public void notify(Long recipientId, NotificationType type, String title, String body, String link) {
        User recipient = userRepository.findById(recipientId)
                .orElseThrow(() -> new ResourceNotFoundException("Destinataire introuvable: id=" + recipientId));

        Notification saved = notificationRepository.save(Notification.builder()
                .recipient(recipient)
                .type(type)
                .title(title)
                .body(body)
                .link(link)
                .isRead(false)
                .build());
        log.debug("Notification IN_APP creee id={} pour user={}", saved.getId(), recipientId);

        boolean emailEnabled = isChannelEnabled(recipientId, type, NotificationChannel.EMAIL, false);
        boolean pushEnabled = isChannelEnabled(recipientId, type, NotificationChannel.PUSH, false);

        if (emailEnabled) {
            sendEmail(recipient, title, body);
        }
        if (pushEnabled) {
            log.info("PUSH would be sent to user={} title='{}' (Firebase non configure)", recipientId, title);
        }
    }

    private void sendEmail(User recipient, String title, String body) {
        if (mailSender == null) {
            log.info("EMAIL would be sent to {} title='{}' (JavaMailSender non configure)",
                    recipient.getEmail(), title);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(recipient.getEmail());
            msg.setSubject(title);
            msg.setText(body);
            mailSender.send(msg);
        } catch (Exception e) {
            log.warn("Echec envoi email a {}: {}", recipient.getEmail(), e.getMessage());
        }
    }

    private boolean isChannelEnabled(Long userId, NotificationType type, NotificationChannel channel, boolean defaultIfMissing) {
        return preferenceRepository.findByUserIdAndNotificationTypeAndChannel(userId, type, channel)
                .map(NotificationPreference::isEnabled)
                .orElse(defaultIfMissing);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> getMyNotifications(Long userId, Pageable pageable) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnread(Long userId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(userId);
    }

    @Override
    @Transactional
    public NotificationResponse markAsRead(Long notificationId, Long currentUserId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable: id=" + notificationId));
        if (!n.getRecipient().getId().equals(currentUserId)) {
            throw new BusinessException("Acces refuse a cette notification");
        }
        n.setRead(true);
        return toResponse(notificationRepository.save(n));
    }

    @Override
    @Transactional
    public void markAllAsRead(Long userId) {
        notificationRepository.markAllAsReadByUser(userId);
    }

    @Override
    @Transactional
    public void deleteNotification(Long notificationId, Long currentUserId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable: id=" + notificationId));
        if (!n.getRecipient().getId().equals(currentUserId)) {
            throw new BusinessException("Acces refuse a cette notification");
        }
        notificationRepository.delete(n);
    }

    @Override
    @Transactional
    public NotificationPreferenceResponse getPreferences(Long userId) {
        List<NotificationPreference> prefs = preferenceRepository.findByUserId(userId);
        if (prefs.isEmpty()) {
            prefs = createDefaultPreferences(userId);
        }
        return toPreferenceResponse(userId, prefs);
    }

    @Override
    @Transactional
    public NotificationPreferenceResponse updatePreferences(Long userId, UpdatePreferencesRequest dto) {
        validateAtLeastOneInAppEnabled(dto);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable: id=" + userId));

        Map<String, NotificationPreference> existing = preferenceRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(p -> key(p.getChannel(), p.getNotificationType()), p -> p));

        List<NotificationPreference> updated = new ArrayList<>();
        for (UpdatePreferencesRequest.PreferenceItem item : dto.getPreferences()) {
            String key = key(item.getChannel(), item.getNotificationType());
            NotificationPreference pref = existing.get(key);
            if (pref == null) {
                pref = NotificationPreference.builder()
                        .user(user)
                        .channel(item.getChannel())
                        .notificationType(item.getNotificationType())
                        .enabled(item.isEnabled())
                        .build();
            } else {
                pref.setEnabled(item.isEnabled());
            }
            updated.add(preferenceRepository.save(pref));
        }
        return toPreferenceResponse(userId, updated);
    }

    private void validateAtLeastOneInAppEnabled(UpdatePreferencesRequest dto) {
        boolean atLeastOneInApp = dto.getPreferences().stream()
                .anyMatch(p -> p.getChannel() == NotificationChannel.IN_APP && p.isEnabled());
        if (!atLeastOneInApp) {
            throw new BusinessException("Au moins un canal IN_APP doit rester active");
        }
    }

    private List<NotificationPreference> createDefaultPreferences(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable: id=" + userId));
        List<NotificationPreference> defaults = new ArrayList<>();
        for (NotificationType type : NotificationType.values()) {
            for (NotificationChannel channel : NotificationChannel.values()) {
                boolean enabled = channel == NotificationChannel.IN_APP;
                defaults.add(NotificationPreference.builder()
                        .user(user)
                        .channel(channel)
                        .notificationType(type)
                        .enabled(enabled)
                        .build());
            }
        }
        return preferenceRepository.saveAll(defaults);
    }

    private String key(NotificationChannel channel, NotificationType type) {
        return channel.name() + "::" + type.name();
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .type(n.getType())
                .title(n.getTitle())
                .body(n.getBody())
                .link(n.getLink())
                .isRead(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }

    private NotificationPreferenceResponse toPreferenceResponse(Long userId, List<NotificationPreference> prefs) {
        List<NotificationPreferenceResponse.PreferenceItem> items = prefs.stream()
                .map(p -> NotificationPreferenceResponse.PreferenceItem.builder()
                        .channel(p.getChannel())
                        .notificationType(p.getNotificationType())
                        .enabled(p.isEnabled())
                        .build())
                .toList();
        return NotificationPreferenceResponse.builder()
                .userId(userId)
                .preferences(items)
                .build();
    }
}
