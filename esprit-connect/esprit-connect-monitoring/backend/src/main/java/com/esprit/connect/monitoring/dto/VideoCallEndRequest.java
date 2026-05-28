package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.Min;

public record VideoCallEndRequest(
        @Min(value = 0, message = "La duree doit etre positive") Integer durationSeconds
) {}
