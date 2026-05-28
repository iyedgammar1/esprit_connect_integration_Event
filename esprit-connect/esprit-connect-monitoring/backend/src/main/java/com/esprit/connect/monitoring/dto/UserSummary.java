package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.UserRole;
import com.esprit.connect.monitoring.enums.PresenceStatus;

public record UserSummary(
        Long id,
        String fullName,
        String email,
        UserRole role,
        String avatarUrl,
        PresenceStatus presenceStatus,
        Boolean isOnline,
        String locationCity,
        String locationCountry,
        String locationLabel,
        String locationAddress,
        Double locationLatitude,
        Double locationLongitude
) {}
