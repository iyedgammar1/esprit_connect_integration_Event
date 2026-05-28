package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
        @NotBlank(message = "Le nom de l'entreprise est obligatoire") @Size(max = 180) String name,
        @Size(max = 600) String description,
        @Size(max = 500) String logoUrl
) {}
