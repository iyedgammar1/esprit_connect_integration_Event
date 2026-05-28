package tn.esprit.connect.linkedin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LinkedInEmailRequest(
        @NotBlank @Email String email
) {}
