package tn.esprit.connect.location.dto;

public record LocationSuggestionDto(
        String label,
        String city,
        String state,
        String country
) {}
