package com.esprit.connect.monitoring.dto;

public record MentorMapItemResponse(
        Long mentorProfileId,
        Long userId,
        String fullName,
        String avatarUrl,
        String companyName,
        String jobTitle,
        Integer matchPercentage
) {}
