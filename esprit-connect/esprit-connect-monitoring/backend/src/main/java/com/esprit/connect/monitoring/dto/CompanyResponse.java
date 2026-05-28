package com.esprit.connect.monitoring.dto;

import java.time.LocalDateTime;

public record CompanyResponse(
        Long id,
        String name,
        String description,
        String logoUrl,
        long availableMentors,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
