package tn.esprit.connect.verification.dto;

import tn.esprit.connect.verification.StudentCardVerificationType;

import java.time.Instant;

public record StudentCardVerifyResponseDto(
        StudentCardVerificationType type,
        String message,
        String detectedAcademicYear,
        String currentAcademicYear,
        String verificationToken,
        Instant expiresAt
) {}
