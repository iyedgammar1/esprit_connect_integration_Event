package tn.esprit.connect.linkedin.oauth;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory store for OAuth2 state parameters (CSRF protection).
 * States expire after 10 minutes. Each state carries an optional intent (e.g. "register").
 */
@Component
public class LinkedInStateStore {

    private static final int TTL_SECONDS = 600;

    public record StateEntry(Instant expiry, String intent) {}

    private final Map<String, StateEntry> store = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    /** Generate a state token with no intent (login flow). */
    public String generateState() {
        return generateState("");
    }

    /** Generate a state token with an explicit intent (e.g. "register"). */
    public String generateState(String intent) {
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        purgeExpired();
        store.put(state, new StateEntry(Instant.now().plusSeconds(TTL_SECONDS), intent != null ? intent : ""));
        return state;
    }

    /**
     * Consume the state and return the intent ("" for login, "register" for registration).
     * Returns null if the state is invalid or expired.
     */
    public String consumeState(String state) {
        if (state == null) return null;
        StateEntry entry = store.remove(state);
        if (entry == null || Instant.now().isAfter(entry.expiry())) return null;
        return entry.intent();
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        store.entrySet().removeIf(e -> now.isAfter(e.getValue().expiry()));
    }
}
