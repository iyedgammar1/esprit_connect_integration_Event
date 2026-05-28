package tn.esprit.connect.profile.dto;

import tn.esprit.connect.user.UserEntity;

import java.time.Instant;

public record ProfileResponse(
        Long id,
        Long userId,
        String email,
        String firstName,
        String lastName,
        String promo,
        String skills,
        String bio,
        String avatarUrl,
        String visibility,
        String linkedinUrl,
        String cvUrl,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProfileResponse from(UserEntity u) {
        return new ProfileResponse(
                u.getId(),
                u.getId(),
                u.getEmail(),
                u.getFirstName(),
                u.getLastName(),
                u.getPromo(),
                u.getSkills(),
                u.getBio(),
                u.getAvatarUrl(),
                u.getVisibility() != null ? u.getVisibility() : "PRIVATE",
                u.getLinkedinUrl(),
                u.getCvUrl(),
                u.getCreatedAt(),
                u.getLastLogin()
        );
    }
}
