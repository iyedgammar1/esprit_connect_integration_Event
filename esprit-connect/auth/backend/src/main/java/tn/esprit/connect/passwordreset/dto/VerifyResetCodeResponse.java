package tn.esprit.connect.passwordreset.dto;

public record VerifyResetCodeResponse(
        String message,
        String resetToken
) {}
