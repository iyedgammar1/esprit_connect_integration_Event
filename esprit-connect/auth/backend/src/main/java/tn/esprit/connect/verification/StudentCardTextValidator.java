package tn.esprit.connect.verification;

import tn.esprit.connect.verification.dto.StudentCardVerificationResultDto;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Validates OCR text from ESPRIT student cards (front + back).
 */
public final class StudentCardTextValidator {

    private static final Pattern ACADEMIC_YEAR =
            Pattern.compile("20\\d{2}\\s*(?:[-\u2013/]\\s*|\\s+)\\s*20\\d{2}");
    private static final Pattern YEAR_PART = Pattern.compile("20\\d{2}");

    private StudentCardTextValidator() {}

    public static String normalize(String s) {
        if (s == null) {
            return "";
        }
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase()
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    public static String currentAcademicYear(LocalDate date) {
        int y = date.getYear();
        int m = date.getMonthValue();
        return m >= 9 ? y + "-" + (y + 1) : (y - 1) + "-" + y;
    }

    public static boolean detectEspritBrand(String... texts) {
        for (String raw : texts) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            String n = normalize(raw);
            if (n.isEmpty()) {
                continue;
            }
            if (n.matches(".*\\bespr[i1lt].*") || n.matches(".*\\bespr\\b.*") || n.contains("esprit")) {
                return true;
            }
            if (n.contains("honoris") || n.contains("se former autrement")) {
                return true;
            }
            if (n.contains("united universities") || n.contains("honori")) {
                return true;
            }
        }
        return false;
    }

    public static List<String> extractAcademicYears(String raw) {
        Set<String> years = new LinkedHashSet<>();
        Matcher matcher = ACADEMIC_YEAR.matcher(raw);
        while (matcher.find()) {
            Matcher parts = YEAR_PART.matcher(matcher.group());
            List<String> found = new ArrayList<>();
            while (parts.find()) {
                found.add(parts.group());
            }
            if (found.size() == 2) {
                years.add(found.get(0) + "-" + found.get(1));
            }
        }
        return new ArrayList<>(years);
    }

    public static StudentCardVerificationResultDto validate(String frontText, String backText) {
        return validate(frontText, backText, LocalDate.now());
    }

    public static StudentCardVerificationResultDto validate(String frontText, String backText, LocalDate today) {
        String raw = frontText + "\n" + backText;
        String t = normalize(raw);
        String frontNorm = normalize(frontText);

        boolean hasCarteEtudiant =
                frontNorm.contains("carte etudiant")
                        || frontNorm.contains("carte etudiante")
                        || t.contains("carte etudiant");
        boolean hasEspritLogo = detectEspritBrand(frontText, backText);
        String currentAY = currentAcademicYear(today);

        List<String> yearMatches = extractAcademicYears(raw);

        boolean hasCurrentAcademicYear =
                yearMatches.contains(currentAY)
                        || t.contains("annee universitaire " + currentAY.replace("-", " "))
                        || t.contains("annee universitaire " + currentAY)
                        || (t.contains("annee universitaire") && yearMatches.contains(currentAY));

        boolean hasOlderAcademicYear = yearMatches.stream()
                .anyMatch(y -> !y.equals(currentAY) && y.compareTo(currentAY) < 0);

        if (!hasCarteEtudiant || !hasEspritLogo) {
            List<String> missing = new ArrayList<>();
            if (!hasCarteEtudiant) missing.add("\"Carte Étudiant\"");
            if (!hasEspritLogo) missing.add("logo ESPRIT");
            return new StudentCardVerificationResultDto(
                    StudentCardVerificationType.invalid,
                    "Carte non reconnue : " + String.join(" et ", missing) + " non détecté(s).",
                    null,
                    currentAY,
                    hasCarteEtudiant,
                    hasEspritLogo,
                    hasCurrentAcademicYear,
                    hasOlderAcademicYear
            );
        }

        if (hasCurrentAcademicYear) {
            return new StudentCardVerificationResultDto(
                    StudentCardVerificationType.student,
                    "Carte étudiant ESPRIT — année universitaire " + currentAY + " vérifiée avec succès.",
                    currentAY,
                    currentAY,
                    true,
                    true,
                    true,
                    hasOlderAcademicYear
            );
        }

        if (hasOlderAcademicYear) {
            String detected = yearMatches.stream()
                    .filter(y -> !y.equals(currentAY) && y.compareTo(currentAY) < 0)
                    .findFirst()
                    .orElse("");
            return new StudentCardVerificationResultDto(
                    StudentCardVerificationType.alumni,
                    "Carte ESPRIT détectée — année universitaire " + detected
                            + ". Votre profil sera enregistré comme Alumni.",
                    detected,
                    currentAY,
                    true,
                    true,
                    false,
                    true
            );
        }

        return new StudentCardVerificationResultDto(
                StudentCardVerificationType.invalid,
                "Année universitaire introuvable. La mention « année universitaire " + currentAY
                        + " » doit être visible sur la carte.",
                null,
                currentAY,
                true,
                true,
                false,
                false
        );
    }
}
