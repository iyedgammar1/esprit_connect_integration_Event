package tn.esprit.connect.linkedin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LinkedInResetPasswordRequest(
        @NotBlank @Email String email,
        @NotBlank String resetToken,
        @NotBlank @Size(min = 8) String newPassword,
        @NotBlank String confirmPassword
) {}
