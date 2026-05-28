package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.GeocodingResultResponse;
import com.esprit.connect.monitoring.service.GeocodingService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@Service
public class GeocodingServiceImpl implements GeocodingService {
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public List<GeocodingResultResponse> search(String query) {
        if (!StringUtils.hasText(query)) {
            return List.of();
        }
        try {
            URI uri = UriComponentsBuilder
                    .fromHttpUrl("https://nominatim.openstreetmap.org/search")
                    .queryParam("q", query.trim())
                    .queryParam("format", "json")
                    .queryParam("limit", "5")
                    .queryParam("addressdetails", "1")
                    .queryParam("countrycodes", "tn")
                    .queryParam("accept-language", "fr")
                    .build()
                    .toUri();

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(10))
                    .header("Accept", "application/json")
                    .header("Accept-Language", "fr")
                    .header("User-Agent", "esprit-connect-monitoring/1.0")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                return List.of();
            }

            JsonNode root = objectMapper.readTree(response.body());
            List<GeocodingResultResponse> results = new ArrayList<>();
            for (JsonNode node : root) {
                JsonNode address = node.path("address");
                String city = firstNonBlank(
                        address.path("city").asText(null),
                        address.path("town").asText(null),
                        address.path("village").asText(null),
                        address.path("suburb").asText(null)
                );
                String country = address.path("country").asText(null);
                String street = firstNonBlank(
                        join(" ", address.path("house_number").asText(null), address.path("road").asText(null)),
                        node.path("display_name").asText("")
                );
                String label = StringUtils.hasText(city) ? city : node.path("display_name").asText("Location");
                results.add(new GeocodingResultResponse(
                        node.path("display_name").asText(),
                        label,
                        street,
                        city,
                        country,
                        node.path("lat").asDouble(),
                        node.path("lon").asDouble()
                ));
            }
            return results;
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (StringUtils.hasText(value)) {
                return value.trim();
            }
        }
        return "";
    }

    private String join(String separator, String... values) {
        return String.join(separator, java.util.Arrays.stream(values).filter(StringUtils::hasText).toList()).trim();
    }
}
