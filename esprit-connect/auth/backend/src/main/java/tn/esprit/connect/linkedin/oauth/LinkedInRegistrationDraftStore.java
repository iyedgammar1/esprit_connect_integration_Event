package tn.esprit.connect.linkedin.oauth;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory store for LinkedIn OAuth registration drafts.
 * After a successful LinkedIn OAuth callback with intent=register,
 * a short-lived draft token is created so the frontend can fetch the
 * pre-filled profile data and complete the Esprit Connect registration form.
 */
@Component
public class LinkedInRegistrationDraftStore {

    private static final int TTL_SECONDS = 300;

    public record DraftEntry(
            Instant expiry,
            String providerId,
            String email,
            String firstName,
            String lastName,
            String pictureUrl
    ) {}

    private final Map<String, DraftEntry> store = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    public String createDraft(String providerId, String email, String firstName, String lastName, String pictureUrl) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        purgeExpired();
        store.put(token, new DraftEntry(
                Instant.now().plusSeconds(TTL_SECONDS),
                providerId, email, firstName, lastName, pictureUrl
        ));
        return token;
    }

    /** Retrieve a draft by token without consuming it (frontend may reload). */
    public DraftEntry getDraft(String token) {
        if (token == null) return null;
        DraftEntry entry = store.get(token);
        if (entry == null || Instant.now().isAfter(entry.expiry())) {
            store.remove(token);
            return null;
        }
        return entry;
    }

    public void consumeDraft(String token) {
        store.remove(token);
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        store.entrySet().removeIf(e -> now.isAfter(e.getValue().expiry()));
    }
}
