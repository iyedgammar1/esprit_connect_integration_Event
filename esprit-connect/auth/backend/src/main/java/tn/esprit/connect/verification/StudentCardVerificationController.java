package tn.esprit.connect.verification;

import net.sourceforge.tess4j.TesseractException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.connect.verification.dto.StudentCardVerifyResponseDto;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/verification")
public class StudentCardVerificationController {

    private final StudentCardVerificationService verificationService;

    public StudentCardVerificationController(StudentCardVerificationService verificationService) {
        this.verificationService = verificationService;
    }

    /**
     * POST /api/verification/student-card
     * multipart: front (image), back (image)
     * optional: frontText, backText (OCR hints — used when app.verification.mock-ocr=true)
     */
    @PostMapping(value = "/student-card", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> verifyStudentCard(
            @RequestPart("front") MultipartFile front,
            @RequestPart("back") MultipartFile back,
            @RequestPart(value = "frontText", required = false) String frontText,
            @RequestPart(value = "backText", required = false) String backText
    ) {
        try {
            StudentCardVerifyResponseDto response =
                    verificationService.verify(front, back, frontText, backText);

            if (response.type() == StudentCardVerificationType.invalid) {
                return ResponseEntity.unprocessableEntity().body(response);
            }
            if (response.verificationToken() == null) {
                return ResponseEntity.unprocessableEntity().body(response);
            }
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IOException | TesseractException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Erreur lors de l'analyse OCR de la carte."));
        }
    }
}
