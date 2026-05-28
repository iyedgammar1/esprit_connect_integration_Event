package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record MenteeLimitRequest(
        @NotNull(message = "La limite est obligatoire")
        @Min(value = 0, message = "La limite minimum est 0")
        @Max(value = 1, message = "La limite maximum est 1 — Please enter a valid number between 0 and 1.")
        Integer maxMentees
) {}
