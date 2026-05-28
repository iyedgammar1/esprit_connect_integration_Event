package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.Set;

public record MatchingScoreRequest(
        Long userId,
        @NotNull(message = "Le profil mentor est obligatoire") Long mentorProfileId,
        @NotNull(message = "Le score est obligatoire")
        @Min(value = 0, message = "Le score doit etre entre 0 et 100")
        @Max(value = 100, message = "Le score doit etre entre 0 et 100")
        Integer score,
        Boolean recommended,
        Set<String> reasons
) {}
