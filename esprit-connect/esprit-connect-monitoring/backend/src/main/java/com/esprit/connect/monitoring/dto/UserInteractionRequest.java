package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.InteractionType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserInteractionRequest(
        Long targetUserId,
        Long targetMentorProfileId,
        @NotNull(message = "Le type d'interaction est obligatoire") InteractionType type,
        @Size(max = 300) String summary,
        @Size(max = 2000) String metadata
) {}
