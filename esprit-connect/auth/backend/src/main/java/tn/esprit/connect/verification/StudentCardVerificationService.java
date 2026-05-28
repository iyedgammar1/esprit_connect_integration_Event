package tn.esprit.connect.verification;

import net.sourceforge.tess4j.TesseractException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.connect.verification.dto.StudentCardVerificationResultDto;
import tn.esprit.connect.verification.dto.StudentCardVerifyResponseDto;

import java.io.IOException;

@Service
public class StudentCardVerificationService {

    private final CardOcrService ocrService;
    private final VerificationTokenStore tokenStore;

    @Value("${app.verification.token-ttl-minutes:30}")
    private int tokenTtlMinutes;

    @Value("${app.verification.mock-ocr:false}")
    private boolean mockOcr;

    public StudentCardVerificationService(CardOcrService ocrService, VerificationTokenStore tokenStore) {
        this.ocrService = ocrService;
        this.tokenStore = tokenStore;
    }

    public StudentCardVerifyResponseDto verify(
            MultipartFile front,
            MultipartFile back,
            String frontTextHint,
            String backTextHint
    ) throws IOException, TesseractException {
        if (front == null || front.isEmpty() || back == null || back.isEmpty()) {
            throw new IllegalArgumentException("Les photos recto et verso sont obligatoires.");
        }

        String frontText;
        String backText;

        if (mockOcr && hasText(frontTextHint) && hasText(backTextHint)) {
            frontText = frontTextHint;
            backText = backTextHint;
        } else {
            frontText = ocrService.extractText(front);
            backText = ocrService.extractText(back);
        }

        StudentCardVerificationResultDto result =
                StudentCardTextValidator.validate(frontText, backText);

        if (result.type() == StudentCardVerificationType.invalid) {
            return new StudentCardVerifyResponseDto(
                    result.type(),
                    result.message(),
                    result.detectedAcademicYear(),
                    result.currentAcademicYear(),
                    null,
                    null
            );
        }

        VerificationTokenStore.StoredVerification stored = tokenStore.issue(
                result.type(),
                result.detectedAcademicYear(),
                tokenTtlMinutes
        );

        return new StudentCardVerifyResponseDto(
                result.type(),
                result.message(),
                result.detectedAcademicYear(),
                result.currentAcademicYear(),
                stored.token(),
                stored.expiresAt()
        );
    }

    public boolean validateToken(String token, StudentCardVerificationType expectedType) {
        return tokenStore.isValid(token);
    }

    public VerificationTokenStore.StoredVerification consumeToken(String token) {
        return tokenStore.consume(token).orElse(null);
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
