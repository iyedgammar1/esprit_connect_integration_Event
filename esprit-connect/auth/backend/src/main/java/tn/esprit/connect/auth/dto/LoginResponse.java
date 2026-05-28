package tn.esprit.connect.auth.dto;

import tn.esprit.connect.user.dto.UserResponse;

public record LoginResponse(
        String tokenType,
        String accessToken,
        String refreshToken,
        long expiresInMs,
        UserResponse user
) {}
