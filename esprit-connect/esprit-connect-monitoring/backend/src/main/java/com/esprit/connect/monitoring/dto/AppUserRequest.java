package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AppUserRequest(
        @NotBlank(message = "Le prenom est obligatoire") @Size(max = 80) String firstName,
        @NotBlank(message = "Le nom est obligatoire") @Size(max = 80) String lastName,
        @NotBlank(message = "L'email est obligatoire") @Email(message = "Email invalide") @Size(max = 140) String email,
        @NotNull(message = "Le role est obligatoire") UserRole role,
        @Size(max = 500) String avatarUrl,
        @Size(max = 120) String locationCity,
        @Size(max = 120) String locationCountry,
        @Size(max = 120) String locationLabel,
        @Size(max = 500) String locationAddress,
        Double locationLatitude,
        Double locationLongitude
) {}
