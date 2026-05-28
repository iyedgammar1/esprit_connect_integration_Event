package tn.esprit.connect.linkedin;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

@Component
public class LinkedInResetCodeStore {

    public record PendingReset(String code, String resetToken, Instant expiresAt) {}

    private final Map<String, PendingReset> byEmail = new ConcurrentHashMap<>();

    public String issueCode(String email, int ttlMinutes) {
        String code = String.format("%06d", ThreadLocalRandom.current().nextInt(1_000_000));
        String resetToken = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plusSeconds(ttlMinutes * 60L);
        byEmail.put(normalize(email), new PendingReset(code, resetToken, expiresAt));
        return code;
    }

    public Optional<String> verifyCode(String email, String code) {
        PendingReset pending = byEmail.get(normalize(email));
        if (pending == null || Instant.now().isAfter(pending.expiresAt())) {
            byEmail.remove(normalize(email));
            return Optional.empty();
        }
        if (!pending.code().equals(code.trim())) {
            return Optional.empty();
        }
        return Optional.of(pending.resetToken());
    }

    public boolean consumeResetToken(String email, String resetToken) {
        PendingReset pending = byEmail.get(normalize(email));
        if (pending == null || Instant.now().isAfter(pending.expiresAt())) {
            byEmail.remove(normalize(email));
            return false;
        }
        if (!pending.resetToken().equals(resetToken)) {
            return false;
        }
        byEmail.remove(normalize(email));
        return true;
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
