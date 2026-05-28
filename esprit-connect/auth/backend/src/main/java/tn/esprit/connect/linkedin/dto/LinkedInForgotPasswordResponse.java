package tn.esprit.connect.linkedin.dto;

public record LinkedInForgotPasswordResponse(
        String message,
        String maskedEmail,
        boolean emailSent,
        String deliveryHint,
        String devCode
) {}
