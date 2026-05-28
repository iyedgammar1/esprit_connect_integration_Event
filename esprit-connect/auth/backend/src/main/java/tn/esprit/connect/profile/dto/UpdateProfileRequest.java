package tn.esprit.connect.profile.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateProfileRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        String promo,
        String skills,
        String bio,
        String avatarUrl,
        @NotBlank @Pattern(regexp = "PUBLIC|PRIVATE|ALUMNI_ONLY") String visibility,
        String linkedinUrl,
        String cvUrl
) {}
