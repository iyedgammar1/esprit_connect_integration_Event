package com.esprit.connect.monitoring.dto;

import java.time.LocalDateTime;
import java.util.Set;

public record MatchingScoreResponse(
        Long id,
        UserSummary user,
        MentorProfileResponse mentorProfile,
        Integer score,
        Boolean recommended,
        Set<String> reasons,
        LocalDateTime calculatedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
