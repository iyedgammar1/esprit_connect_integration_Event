package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.RelationshipStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record MentorshipRelationshipResponse(
        Long id,
        Long requestId,
        MentorProfileResponse mentorProfile,
        UserSummary mentee,
        RelationshipStatus status,
        LocalDate startDate,
        LocalDate endDate,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
