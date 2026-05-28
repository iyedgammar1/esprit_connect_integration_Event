package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.RelationshipStatus;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record MentorshipRelationshipRequest(
        Long requestId,
        RelationshipStatus status,
        LocalDate startDate,
        LocalDate endDate,
        @Size(max = 1200) String notes
) {}
