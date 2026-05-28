package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.FollowRequestStatus;
import com.esprit.connect.monitoring.enums.NotificationStatus;
import com.esprit.connect.monitoring.enums.NotificationType;

import java.time.LocalDateTime;
import java.util.Map;

public record NotificationResponse(
        Long id,
        NotificationType type,
        Long senderUserId,
        Long receiverUserId,
        String senderName,
        String receiverName,
        NotificationActorResponse sender,
        NotificationActorResponse receiver,
        String title,
        String message,
        NotificationStatus status,
        FollowRequestStatus followRequestStatus,
        String actionUrl,
        Map<String, Object> metadata,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime readAt
) {}
