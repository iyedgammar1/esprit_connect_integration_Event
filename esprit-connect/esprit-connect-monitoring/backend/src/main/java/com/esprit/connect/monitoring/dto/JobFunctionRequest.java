package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record JobFunctionRequest(
        @NotBlank(message = "Le nom de la fonction est obligatoire") @Size(max = 180) String name,
        @Size(max = 600) String description
) {}
