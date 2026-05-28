package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record MentorProfileRequest(
        @NotNull(message = "L'utilisateur est obligatoire") Long userId,
        @NotNull(message = "L'entreprise est obligatoire") Long companyId,
        @NotNull(message = "L'industrie est obligatoire") Long industryId,
        @NotNull(message = "La fonction est obligatoire") Long jobFunctionId,
        @NotBlank(message = "Le poste est obligatoire") @Size(max = 160) String jobTitle,
        @Size(max = 2000) String biography,
        @Size(max = 160) String fieldOfStudy,
        @Size(max = 160) String degree,
        @Size(max = 40) String graduationYear,
        @Size(max = 240) String institutionProgram,
        @Size(max = 160) String otherEducationDegree,
        @Size(max = 40) String otherEducationGraduationYear,
        @Size(max = 40) String phone,
        @Size(max = 300) String address,
        Double latitude,
        Double longitude,
        Boolean available,
        @Min(value = 0, message = "Le pourcentage doit etre entre 0 et 100")
        @Max(value = 100, message = "Le pourcentage doit etre entre 0 et 100")
        Integer matchPercentage,
        Set<String> skills
) {}
