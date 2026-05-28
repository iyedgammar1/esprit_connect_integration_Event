package tn.esprit.connect.verification;

import org.junit.jupiter.api.Test;
import tn.esprit.connect.verification.dto.StudentCardVerificationResultDto;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class StudentCardTextValidatorTest {

    @Test
    void acceptsCurrentStudentCard() {
        String front = """
                ESPRIT
                Carte Étudiant
                Nom Prénom
                """;
        String back = """
                Année universitaire 2025-2026
                Code barre
                """;

        StudentCardVerificationResultDto result = StudentCardTextValidator.validate(
                front, back, LocalDate.of(2026, 5, 19));

        assertEquals(StudentCardVerificationType.student, result.type());
        assertTrue(result.hasCarteEtudiant());
        assertTrue(result.hasEspritLogo());
        assertEquals("2025-2026", result.detectedAcademicYear());
    }

    @Test
    void detectsAlumniFromOlderYear() {
        String front = "ESPRIT\nCarte Étudiant\n";
        String back = "Année universitaire 2023-2024\n";

        StudentCardVerificationResultDto result = StudentCardTextValidator.validate(
                front, back, LocalDate.of(2026, 5, 19));

        assertEquals(StudentCardVerificationType.alumni, result.type());
        assertEquals("2023-2024", result.detectedAcademicYear());
    }

    @Test
    void rejectsMissingLogo() {
        String front = "Carte Étudiant\n";
        String back = "Année universitaire 2025-2026\n";

        StudentCardVerificationResultDto result = StudentCardTextValidator.validate(
                front, back, LocalDate.of(2026, 5, 19));

        assertEquals(StudentCardVerificationType.invalid, result.type());
        assertFalse(result.hasEspritLogo());
    }

    @Test
    void acceptsEspritOcrVariantsAndSpacedYear() {
        String front = """
                espr
                Se former autrement
                CARTE ETUDIANT
                Annee universitaire 2025 / 2026
                """;
        String back = "honoris united universities\n";

        StudentCardVerificationResultDto result = StudentCardTextValidator.validate(
                front, back, LocalDate.of(2026, 5, 19));

        assertEquals(StudentCardVerificationType.student, result.type());
        assertTrue(result.hasEspritLogo());
        assertEquals("2025-2026", result.detectedAcademicYear());
    }
}
