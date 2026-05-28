package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.PresenceStatus;

public record NotificationActorResponse(
        Long userId,
        String displayName,
        String avatarUrl,
        PresenceStatus presenceStatus,
        Boolean isOnline
) {}
