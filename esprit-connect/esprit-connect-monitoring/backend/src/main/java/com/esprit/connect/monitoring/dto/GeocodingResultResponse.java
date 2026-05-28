package com.esprit.connect.monitoring.dto;

public record GeocodingResultResponse(
        String displayName,
        String label,
        String address,
        String city,
        String country,
        Double latitude,
        Double longitude
) {}
