package tn.esprit.connect.linkedin.oauth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record LinkedInTokenResponse(
        @JsonProperty("access_token") String accessToken,
        @JsonProperty("expires_in") long expiresIn,
        @JsonProperty("token_type") String tokenType
) {}
