package com.esprit.social.dto.response;

import com.esprit.social.entity.Notification;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        String type,
        Long postId,
        String actorName,
        boolean read,
        LocalDateTime createdAt
) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getType().name(),
                n.getPostId(),
                n.getActorName(),
                n.isRead(),
                n.getCreatedAt()
        );
    }
}
