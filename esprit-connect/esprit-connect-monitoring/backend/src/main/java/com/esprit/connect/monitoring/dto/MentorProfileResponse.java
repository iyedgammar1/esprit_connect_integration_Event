package com.esprit.connect.monitoring.dto;

import java.time.LocalDateTime;
import java.util.Set;

public record MentorProfileResponse(
        Long id,
        UserSummary user,
        ReferenceResponse company,
        ReferenceResponse industry,
        ReferenceResponse jobFunction,
        String jobTitle,
        String biography,
        String fieldOfStudy,
        String degree,
        String graduationYear,
        String institutionProgram,
        String otherEducationDegree,
        String otherEducationGraduationYear,
        String phone,
        String address,
        Double latitude,
        Double longitude,
        Boolean available,
        Integer matchPercentage,
        Set<String> skills,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
