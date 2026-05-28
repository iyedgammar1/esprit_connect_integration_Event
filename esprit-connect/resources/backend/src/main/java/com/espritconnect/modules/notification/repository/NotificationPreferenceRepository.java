package com.espritconnect.modules.notification.repository;

import com.espritconnect.modules.notification.entity.NotificationPreference;
import com.espritconnect.modules.notification.entity.enums.NotificationChannel;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, Long> {

    List<NotificationPreference> findByUserId(Long userId);

    Optional<NotificationPreference> findByUserIdAndNotificationTypeAndChannel(
            Long userId, NotificationType notificationType, NotificationChannel channel);

    void deleteByUserId(Long userId);
}
