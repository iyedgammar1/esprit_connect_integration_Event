package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.RequestStatus;

import java.time.LocalDateTime;

public record MentorshipRequestResponse(
        Long id,
        MentorProfileResponse mentorProfile,
        UserSummary requester,
        RequestStatus status,
        String message,
        LocalDateTime requestedAt,
        LocalDateTime respondedAt,
        Long relationshipId,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
