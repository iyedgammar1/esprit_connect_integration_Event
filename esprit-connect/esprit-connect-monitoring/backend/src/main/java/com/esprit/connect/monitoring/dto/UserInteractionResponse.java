package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.InteractionType;

import java.time.LocalDateTime;

public record UserInteractionResponse(
        Long id,
        UserSummary actor,
        UserSummary targetUser,
        Long targetMentorProfileId,
        InteractionType type,
        String summary,
        String metadata,
        LocalDateTime occurredAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
