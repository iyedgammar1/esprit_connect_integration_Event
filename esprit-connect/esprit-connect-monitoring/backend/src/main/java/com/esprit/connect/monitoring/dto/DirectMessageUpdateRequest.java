package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DirectMessageUpdateRequest(
        @NotBlank(message = "Le contenu du message est obligatoire.")
        @Size(max = 4000, message = "Le message ne doit pas depasser 4000 caracteres.")
        String body
) {}
