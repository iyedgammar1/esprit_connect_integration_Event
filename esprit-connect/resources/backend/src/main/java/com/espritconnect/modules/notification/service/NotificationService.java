package com.espritconnect.modules.notification.service;

import com.espritconnect.modules.notification.dto.request.UpdatePreferencesRequest;
import com.espritconnect.modules.notification.dto.response.NotificationPreferenceResponse;
import com.espritconnect.modules.notification.dto.response.NotificationResponse;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Interface publique du module Notifications, consommable par tous les autres modules.
 */
public interface NotificationService {

    /**
     * Methode principale appelee par les autres modules pour envoyer une notification.
     *  1. Cree et sauvegarde la Notification (toujours)
     *  2. Recupere les preferences pour ce type
     *  3. Si EMAIL active -> sendEmail (log si non configure)
     *  4. Si PUSH active -> log "PUSH would be sent"
     *  5. Si IN_APP active -> deja fait a l'etape 1
     */
    void notify(Long recipientId, NotificationType type, String title, String body, String link);

    Page<NotificationResponse> getMyNotifications(Long userId, Pageable pageable);

    long countUnread(Long userId);

    NotificationResponse markAsRead(Long notificationId, Long currentUserId);

    void markAllAsRead(Long userId);

    void deleteNotification(Long notificationId, Long currentUserId);

    NotificationPreferenceResponse getPreferences(Long userId);

    NotificationPreferenceResponse updatePreferences(Long userId, UpdatePreferencesRequest dto);
}
