package tn.esprit.connect.verification;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class VerificationTokenStore {

    public record StoredVerification(
            String token,
            StudentCardVerificationType type,
            String detectedAcademicYear,
            Instant expiresAt
    ) {}

    private final Map<String, StoredVerification> tokens = new ConcurrentHashMap<>();

    public StoredVerification issue(StudentCardVerificationType type, String detectedAcademicYear, int ttlMinutes) {
        String token = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plusSeconds(ttlMinutes * 60L);
        StoredVerification stored = new StoredVerification(token, type, detectedAcademicYear, expiresAt);
        tokens.put(token, stored);
        return stored;
    }

    public Optional<StoredVerification> consume(String token) {
        StoredVerification stored = tokens.remove(token);
        if (stored == null) {
            return Optional.empty();
        }
        if (stored.expiresAt().isBefore(Instant.now())) {
            return Optional.empty();
        }
        return Optional.of(stored);
    }

    public boolean isValid(String token) {
        StoredVerification stored = tokens.get(token);
        return stored != null && stored.expiresAt().isAfter(Instant.now());
    }
}
