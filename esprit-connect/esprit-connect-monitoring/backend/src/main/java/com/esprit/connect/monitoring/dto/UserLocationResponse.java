package com.esprit.connect.monitoring.dto;

public record UserLocationResponse(
        String locationLabel,
        String locationAddress,
        String locationCity,
        String locationCountry,
        Double locationLatitude,
        Double locationLongitude
) {}
