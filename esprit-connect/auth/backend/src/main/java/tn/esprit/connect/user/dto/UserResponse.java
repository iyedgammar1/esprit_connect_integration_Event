package tn.esprit.connect.user.dto;

import tn.esprit.connect.registration.RegistrationRequestEntity;
import tn.esprit.connect.user.AccountStatus;
import tn.esprit.connect.user.RoleName;
import tn.esprit.connect.user.UserEntity;

import java.time.Instant;

public record UserResponse(
        Long id,
        String email,
        AccountStatus status,
        boolean emailVerified,
        RoleName role,
        String firstName,
        String lastName,
        Instant createdAt,
        Instant lastLogin,
        String avatarUrl,
        String studentId,
        String dateOfBirth,
        String fieldOfStudy,
        String institution,
        String additionalDegrees,
        String location,
        String willingHelp,
        String seekingHelp,
        String promo,
        /** true = ligne dans registration_requests ; false = compte users (y compris legacy en attente). */
        boolean registrationRequest
) {
    public static UserResponse from(UserEntity u) {
        return new UserResponse(
                u.getId(),
                u.getEmail(),
                u.getStatus(),
                u.isEmailVerified(),
                u.getRole(),
                u.getFirstName(),
                u.getLastName(),
                u.getCreatedAt(),
                u.getLastLogin(),
                u.getAvatarUrl(),
                u.getStudentId(),
                u.getDateOfBirth(),
                u.getFieldOfStudy(),
                u.getInstitution(),
                u.getAdditionalDegrees(),
                u.getLocation(),
                u.getWillingHelp(),
                u.getSeekingHelp(),
                u.getPromo(),
                false
        );
    }

    /** Vue admin d'une demande d'inscription (pas encore dans la table users). */
    public static UserResponse fromPendingRequest(RegistrationRequestEntity r) {
        return new UserResponse(
                r.getId(),
                r.getEmail(),
                AccountStatus.PENDING_ADMIN_REVIEW,
                false,
                r.getRole(),
                r.getFirstName(),
                r.getLastName(),
                r.getCreatedAt(),
                null,
                r.getAvatarUrl(),
                r.getStudentId(),
                r.getDateOfBirth(),
                r.getFieldOfStudy(),
                r.getInstitution(),
                r.getAdditionalDegrees(),
                r.getLocation(),
                r.getWillingHelp(),
                r.getSeekingHelp(),
                r.getPromo(),
                true
        );
    }
}
