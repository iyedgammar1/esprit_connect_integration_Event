package tn.esprit.connect.registration;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Stores bcrypt-hashed passwords temporarily under a one-time opaque token.
 * Used so the alumni registration email link can land on step 2 directly
 * without requiring the user to re-enter their password.
 */
@Component
public class PrehashedPasswordStore {

    private static final int TTL_SECONDS = 1800;

    private record Entry(String hash, Instant expiry) {}

    private final Map<String, Entry> store = new ConcurrentHashMap<>();

    /** Saves the hash and returns an opaque reference token. */
    public String store(String bcryptHash) {
        String ref = UUID.randomUUID().toString();
        purgeExpired();
        store.put(ref, new Entry(bcryptHash, Instant.now().plusSeconds(TTL_SECONDS)));
        return ref;
    }

    /** Retrieves and consumes the hash. Returns null if not found or expired. */
    public String consume(String ref) {
        if (ref == null) return null;
        Entry entry = store.remove(ref);
        if (entry == null || Instant.now().isAfter(entry.expiry())) return null;
        return entry.hash();
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        store.entrySet().removeIf(e -> now.isAfter(e.getValue().expiry()));
    }
}
