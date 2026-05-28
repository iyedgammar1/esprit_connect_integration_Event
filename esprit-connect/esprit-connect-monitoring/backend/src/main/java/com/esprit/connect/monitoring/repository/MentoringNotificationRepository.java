package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.Notification;
import com.esprit.connect.monitoring.enums.NotificationStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MentoringNotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByReceiverIdOrderByCreatedAtDesc(Long receiverId);
    List<Notification> findByReceiverIdOrderByCreatedAtDesc(Long receiverId, Pageable pageable);
    Optional<Notification> findByIdAndReceiverId(Long id, Long receiverId);
    long countByReceiverIdAndStatus(Long receiverId, NotificationStatus status);
}
