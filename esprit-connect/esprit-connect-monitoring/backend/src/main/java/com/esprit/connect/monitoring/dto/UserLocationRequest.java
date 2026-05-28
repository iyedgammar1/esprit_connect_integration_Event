package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserLocationRequest(
        @Size(max = 120) String locationLabel,
        @Size(max = 500) String locationAddress,
        @Size(max = 120) String locationCity,
        @Size(max = 120) String locationCountry,
        @NotNull(message = "La latitude est obligatoire") Double locationLatitude,
        @NotNull(message = "La longitude est obligatoire") Double locationLongitude
) {}
