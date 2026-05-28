package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.UserRole;
import com.esprit.connect.monitoring.enums.PresenceStatus;

import java.time.LocalDateTime;

public record AppUserResponse(
        Long id,
        String firstName,
        String lastName,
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
        Double locationLongitude,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
