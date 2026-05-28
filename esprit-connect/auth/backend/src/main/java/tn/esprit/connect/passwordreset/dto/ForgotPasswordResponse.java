package tn.esprit.connect.passwordreset.dto;

public record ForgotPasswordResponse(
        String message,
        String maskedEmail
) {}
