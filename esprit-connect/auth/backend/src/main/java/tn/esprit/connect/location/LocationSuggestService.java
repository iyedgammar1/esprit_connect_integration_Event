package tn.esprit.connect.location;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;
import tn.esprit.connect.location.dto.LocationSuggestionDto;

import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Autocomplete via Photon (OpenStreetMap) — free, no API key required.
 * @see <a href="https://photon.komoot.io/">photon.komoot.io</a>
 */
@Service
public class LocationSuggestService {

    private static final Logger log = LoggerFactory.getLogger(LocationSuggestService.class);
    private static final int MIN_QUERY_LENGTH = 2;
    private static final int MAX_LIMIT = 20;

    private final RestClient restClient;
    private final String photonBaseUrl;
    private final int defaultLimit;

    public LocationSuggestService(
            @Value("${app.location.photon-base-url:https://photon.komoot.io/api}") String photonBaseUrl,
            @Value("${app.location.default-limit:15}") int defaultLimit) {
        this.restClient = RestClient.create();
        this.photonBaseUrl = photonBaseUrl;
        this.defaultLimit = defaultLimit;
    }

    public List<LocationSuggestionDto> suggest(String query, Integer limit) {
        if (query == null) {
            return List.of();
        }
        String q = query.trim();
        if (q.length() < MIN_QUERY_LENGTH) {
            return List.of();
        }
        int lim = limit == null ? defaultLimit : Math.min(Math.max(limit, 1), MAX_LIMIT);
        try {
            URI uri = UriComponentsBuilder.fromUriString(photonBaseUrl)
                    .queryParam("q", q)
                    .queryParam("limit", lim)
                    .queryParam("lang", "fr")
                    .build()
                    .encode()
                    .toUri();

            JsonNode root = restClient.get()
                    .uri(uri)
                    .retrieve()
                    .body(JsonNode.class);
            List<LocationSuggestionDto> results = parseResponse(root);
            log.debug("Location suggest q='{}' -> {} results", q, results.size());
            return results;
        } catch (Exception ex) {
            log.warn("Location suggest failed for q='{}': {}", q, ex.getMessage());
            return List.of();
        }
    }

    private List<LocationSuggestionDto> parseResponse(JsonNode root) {
        if (root == null || !root.has("features")) {
            return List.of();
        }
        Set<String> seen = new LinkedHashSet<>();
        List<LocationSuggestionDto> out = new ArrayList<>();
        for (JsonNode feature : root.get("features")) {
            JsonNode props = feature.get("properties");
            if (props == null || props.isNull()) {
                continue;
            }
            String city = firstNonBlank(
                    text(props, "city"),
                    text(props, "name"),
                    text(props, "locality"),
                    text(props, "town"),
                    text(props, "village"),
                    text(props, "municipality"),
                    text(props, "district")
            );
            String state = firstNonBlank(
                    text(props, "state"),
                    text(props, "county"),
                    text(props, "region")
            );
            String country = text(props, "country");
            String label = buildLabel(city, state, country);
            if (label.isBlank() || !seen.add(label)) {
                continue;
            }
            out.add(new LocationSuggestionDto(label, city, state, country));
        }
        return out;
    }

    private static String buildLabel(String city, String state, String country) {
        List<String> parts = new ArrayList<>();
        if (city != null && !city.isBlank()) {
            parts.add(city.trim());
        }
        if (state != null && !state.isBlank() && !state.equalsIgnoreCase(city)) {
            parts.add(state.trim());
        }
        if (country != null && !country.isBlank()) {
            String c = country.trim();
            if (parts.isEmpty() || parts.stream().noneMatch(p -> p.equalsIgnoreCase(c))) {
                parts.add(c);
            }
        }
        return String.join(", ", parts);
    }

    private static String text(JsonNode node, String field) {
        if (!node.has(field) || node.get(field).isNull()) {
            return null;
        }
        String v = node.get(field).asText().trim();
        return v.isEmpty() ? null : v;
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v;
            }
        }
        return null;
    }
}
