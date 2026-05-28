package tn.esprit.connect.passwordreset;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.mail.MailNotificationService;
import tn.esprit.connect.passwordreset.dto.*;
import tn.esprit.connect.user.UserEntity;
import tn.esprit.connect.user.UserRepository;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final int OTP_TTL_MINUTES = 10;
    private static final int RESET_TOKEN_TTL_MINUTES = 30;

    private final PasswordResetOtpRepository otpRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailNotificationService mailService;

    public PasswordResetService(PasswordResetOtpRepository otpRepository,
                                UserRepository userRepository,
                                PasswordEncoder passwordEncoder,
                                MailNotificationService mailService) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailService = mailService;
    }

    @Transactional
    public ForgotPasswordResponse requestOtp(ForgotPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        // Generic message regardless of whether email exists (security best practice)
        String genericMsg = "Si cette adresse email existe, un code de vérification a été envoyé.";

        Optional<UserEntity> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return new ForgotPasswordResponse(genericMsg, maskEmail(email));
        }

        // Invalidate previous OTPs for this email
        otpRepository.invalidateAllForEmail(email);

        String code = String.format("%06d", ThreadLocalRandom.current().nextInt(1_000_000));

        PasswordResetOtpEntity otp = new PasswordResetOtpEntity();
        otp.setEmail(email);
        otp.setOtpHash(passwordEncoder.encode(code));
        otp.setOtpExpiresAt(Instant.now().plusSeconds(OTP_TTL_MINUTES * 60L));
        otpRepository.save(otp);

        boolean sent = mailService.sendOtpResetCode(email, code, OTP_TTL_MINUTES);
        if (!sent) {
            log.info("=== OTP de réinitialisation pour {} : {} (valide {} min) ===",
                    email, code, OTP_TTL_MINUTES);
        }

        return new ForgotPasswordResponse(genericMsg, maskEmail(email));
    }

    @Transactional
    public VerifyResetCodeResponse verifyCode(VerifyResetCodeRequest request) {
        String email = request.email().trim().toLowerCase();
        String code = request.code().trim();

        PasswordResetOtpEntity otp = otpRepository
                .findActiveOtpForEmail(email, Instant.now())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        "Aucun code actif trouvé. Veuillez en demander un nouveau."));

        if (otp.getAttempts() >= otp.getMaxAttempts()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Trop de tentatives. Veuillez demander un nouveau code.");
        }

        if (!passwordEncoder.matches(code, otp.getOtpHash())) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            int remaining = otp.getMaxAttempts() - otp.getAttempts();
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Code incorrect. " + remaining + " tentative(s) restante(s).");
        }

        // Code valid — generate reset token
        String resetToken = UUID.randomUUID().toString();
        otp.setResetTokenHash(sha256Hex(resetToken));
        otp.setResetTokenExpiresAt(Instant.now().plusSeconds(RESET_TOKEN_TTL_MINUTES * 60L));
        otp.setVerified(true);
        otpRepository.save(otp);

        return new VerifyResetCodeResponse("Code vérifié. Choisissez un nouveau mot de passe.", resetToken);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String email = request.email().trim().toLowerCase();

        PasswordResetOtpEntity otp = otpRepository
                .findActiveResetTokenForEmail(email, Instant.now())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        "Session de réinitialisation invalide ou expirée."));

        if (!sha256Hex(request.resetToken()).equals(otp.getResetTokenHash())) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Token de réinitialisation invalide.");
        }

        UserEntity user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable."));

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        otp.setUsed(true);
        otpRepository.save(otp);
    }

    private static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return email;
        String local = email.substring(0, at);
        return local.charAt(0) + "*".repeat(Math.max(1, local.length() - 1)) + email.substring(at);
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
