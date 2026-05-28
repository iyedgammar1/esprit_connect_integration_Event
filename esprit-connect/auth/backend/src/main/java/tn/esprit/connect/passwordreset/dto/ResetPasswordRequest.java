package tn.esprit.connect.passwordreset.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank @Email String email,
        @NotBlank String resetToken,
        @NotBlank @Size(min = 8, message = "Le mot de passe doit contenir au moins 8 caractères") String newPassword
) {}
