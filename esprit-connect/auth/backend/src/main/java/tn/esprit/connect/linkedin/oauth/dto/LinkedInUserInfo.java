package tn.esprit.connect.linkedin.oauth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record LinkedInUserInfo(
        String sub,
        String email,
        @JsonProperty("given_name") String givenName,
        @JsonProperty("family_name") String familyName,
        String picture,
        @JsonProperty("email_verified") Boolean emailVerified
) {}
