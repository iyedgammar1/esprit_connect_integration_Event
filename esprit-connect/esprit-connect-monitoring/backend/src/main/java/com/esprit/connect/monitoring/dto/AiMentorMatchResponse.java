package com.esprit.connect.monitoring.dto;

import java.util.List;

public record AiMentorMatchResponse(
        Long mentorId,
        Long mentorUserId,
        String mentorName,
        String jobTitle,
        String companyName,
        String location,
        String avatarUrl,
        int matchScore,
        List<String> reasons,
        List<String> matchedCriteria
) {}
