package tn.esprit.connect.linkedin.dto;

public record LinkedInVerifyCodeResponse(
        String message,
        String resetToken
) {}
