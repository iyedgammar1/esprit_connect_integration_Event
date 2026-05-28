package tn.esprit.connect.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Email String email,
        @Size(min = 8) String password,
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank String role,
        String avatarUrl,
        String studentId,
        String dateOfBirth,
        String fieldOfStudy,
        String institution,
        String additionalDegrees,
        String location,
        String willingHelp,
        String seekingHelp,
        String cardVerificationToken,
        String detectedAcademicYear,
        String cardVerificationType,
        String linkedInProviderId,
        String promo,
        String passwordRef
) {}
