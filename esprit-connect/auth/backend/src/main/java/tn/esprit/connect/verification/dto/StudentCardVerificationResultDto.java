package tn.esprit.connect.verification.dto;

import tn.esprit.connect.verification.StudentCardVerificationType;

public record StudentCardVerificationResultDto(
        StudentCardVerificationType type,
        String message,
        String detectedAcademicYear,
        String currentAcademicYear,
        boolean hasCarteEtudiant,
        boolean hasEspritLogo,
        boolean hasCurrentAcademicYear,
        boolean hasOlderAcademicYear
) {}
