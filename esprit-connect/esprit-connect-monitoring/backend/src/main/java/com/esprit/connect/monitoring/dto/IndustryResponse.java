package com.esprit.connect.monitoring.dto;

import java.time.LocalDateTime;

public record IndustryResponse(
        Long id,
        String name,
        String description,
        long availableMentors,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
