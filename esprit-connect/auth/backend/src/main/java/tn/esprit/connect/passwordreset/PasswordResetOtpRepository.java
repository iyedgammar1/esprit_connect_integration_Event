package tn.esprit.connect.passwordreset;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PasswordResetOtpRepository extends JpaRepository<PasswordResetOtpEntity, Long> {

    List<PasswordResetOtpEntity> findByEmailAndUsedFalse(String email);

    @Modifying
    @Query("UPDATE PasswordResetOtpEntity p SET p.used = true WHERE p.email = :email AND p.used = false")
    void invalidateAllForEmail(String email);

    @Query("SELECT p FROM PasswordResetOtpEntity p WHERE p.email = :email AND p.used = false AND p.otpExpiresAt > :now ORDER BY p.createdAt DESC")
    Optional<PasswordResetOtpEntity> findActiveOtpForEmail(String email, Instant now);

    @Query("SELECT p FROM PasswordResetOtpEntity p WHERE p.email = :email AND p.verified = true AND p.used = false AND p.resetTokenExpiresAt > :now ORDER BY p.createdAt DESC")
    Optional<PasswordResetOtpEntity> findActiveResetTokenForEmail(String email, Instant now);
}
