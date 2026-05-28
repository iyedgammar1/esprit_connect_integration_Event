package tn.esprit.connect.registration;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory store for alumni registration drafts.
 * The draft is saved after step 1 and retrieved when the user clicks
 * the email verification link — works across browser tabs.
 */
@Component
public class RegistrationDraftStore {

    private static final int TTL_SECONDS = 1800; // 30 minutes

    public record DraftEntry(
            Instant expiry,
            String role,
            String firstName,
            String lastName,
            String email,
            String dateOfBirth,
            String institution,
            String promo,
            String profilePhotoUrl,
            String passwordHash
    ) {}

    private final Map<String, DraftEntry> store = new ConcurrentHashMap<>();

    public void saveDraft(String token, DraftEntry entry) {
        purgeExpired();
        store.put(token, entry);
    }

    public DraftEntry getDraftAndConsume(String token) {
        if (token == null) return null;
        DraftEntry entry = store.remove(token);
        if (entry == null || Instant.now().isAfter(entry.expiry())) return null;
        return entry;
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        store.entrySet().removeIf(e -> now.isAfter(e.getValue().expiry()));
    }

    public DraftEntry buildEntry(String role, String firstName, String lastName,
                                  String email, String dateOfBirth, String institution,
                                  String promo, String profilePhotoUrl, String passwordHash) {
        return new DraftEntry(
                Instant.now().plusSeconds(TTL_SECONDS),
                role, firstName, lastName, email,
                dateOfBirth, institution, promo, profilePhotoUrl, passwordHash
        );
    }
}
