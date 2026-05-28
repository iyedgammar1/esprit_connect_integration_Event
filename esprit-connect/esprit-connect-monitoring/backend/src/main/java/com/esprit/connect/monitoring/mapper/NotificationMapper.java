package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.NotificationActorResponse;
import com.esprit.connect.monitoring.dto.NotificationResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.Notification;
import com.esprit.connect.monitoring.enums.PresenceStatus;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Map;

@Component
public class NotificationMapper {
    private final ObjectMapper objectMapper;

    public NotificationMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public NotificationResponse toResponse(Notification notification) {
        if (notification == null) {
            return null;
        }
        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getSender().getId(),
                notification.getReceiver().getId(),
                notification.getSenderName(),
                notification.getReceiverName(),
                toActor(notification.getSender(), notification.getSenderName()),
                toActor(notification.getReceiver(), notification.getReceiverName()),
                notification.getTitle(),
                notification.getMessage(),
                notification.getStatus(),
                notification.getFollowRequestStatus(),
                notification.getActionUrl(),
                metadataAsMap(notification.getMetadata()),
                notification.getCreatedAt(),
                notification.getUpdatedAt(),
                notification.getReadAt()
        );
    }

    private NotificationActorResponse toActor(AppUser user, String fallbackName) {
        PresenceStatus presence = user.getPresenceStatus() == null ? PresenceStatus.OFFLINE : user.getPresenceStatus();
        String displayName = StringUtils.hasText(user.getFullName()) ? user.getFullName() : fallbackName;
        return new NotificationActorResponse(
                user.getId(),
                displayName,
                user.getAvatarUrl(),
                presence,
                presence == PresenceStatus.ONLINE
        );
    }

    private Map<String, Object> metadataAsMap(String metadata) {
        if (!StringUtils.hasText(metadata)) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(metadata, new TypeReference<>() {});
        } catch (Exception ignored) {
            return Map.of("raw", metadata);
        }
    }
}
