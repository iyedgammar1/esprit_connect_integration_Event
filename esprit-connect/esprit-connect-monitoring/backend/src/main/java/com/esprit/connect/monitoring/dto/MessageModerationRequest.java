package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MessageModerationRequest(
        @NotBlank(message = "Le texte a analyser est obligatoire") @Size(max = 4000) String text,
        @Size(max = 40) String context
) {}
