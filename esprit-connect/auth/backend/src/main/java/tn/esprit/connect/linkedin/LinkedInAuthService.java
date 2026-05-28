package tn.esprit.connect.linkedin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.linkedin.dto.*;
import tn.esprit.connect.mail.MailNotificationService;

import java.time.Instant;
import java.util.Optional;

@Service
public class LinkedInAuthService {

    private static final Logger log = LoggerFactory.getLogger(LinkedInAuthService.class);

    private final LinkedInAccountRepository accountRepository;
    private final LinkedInResetCodeStore resetCodeStore;
    private final PasswordEncoder passwordEncoder;
    private final MailNotificationService mailNotificationService;

    @Value("${app.linkedin.reset-code-ttl-minutes:15}")
    private int resetCodeTtlMinutes;

    public LinkedInAuthService(
            LinkedInAccountRepository accountRepository,
            LinkedInResetCodeStore resetCodeStore,
            PasswordEncoder passwordEncoder,
            MailNotificationService mailNotificationService
    ) {
        this.accountRepository = accountRepository;
        this.resetCodeStore = resetCodeStore;
        this.passwordEncoder = passwordEncoder;
        this.mailNotificationService = mailNotificationService;
    }

    @Transactional
    public LinkedInMessageResponse login(LinkedInLoginRequest request) {
        String email = normalize(request.email());
        LinkedInAccountEntity account = accountRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Identifiants LinkedIn incorrects. Utilisez « Mot de passe oublié » pour définir un mot de passe."));

        if (!passwordEncoder.matches(request.password(), account.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants LinkedIn incorrects.");
        }

        return new LinkedInMessageResponse("Connexion LinkedIn réussie.");
    }

    public LinkedInForgotPasswordResponse requestResetCode(LinkedInEmailRequest request) {
        String email = normalize(request.email());
        String code = resetCodeStore.issueCode(email, resetCodeTtlMinutes);

        boolean emailSent = mailNotificationService.sendLinkedInResetCode(email, code, resetCodeTtlMinutes);

        if (emailSent) {
            return new LinkedInForgotPasswordResponse(
                    "Un code de vérification a été envoyé à votre adresse e-mail.",
                    maskEmail(email),
                    true,
                    null,
                    null
            );
        }

        log.info("=== Code LinkedIn (e-mail non configuré) pour {} : {} (valide {} min) ===",
                email, code, resetCodeTtlMinutes);

        return new LinkedInForgotPasswordResponse(
                "Code généré. Consultez le code affiché ci-dessous (e-mail non configuré).",
                maskEmail(email),
                false,
                "Aucun e-mail n'est envoyé tant que le serveur SMTP n'est pas configuré "
                        + "(app.mail.enabled=true + identifiants SMTP).",
                code
        );
    }

    public LinkedInVerifyCodeResponse verifyCode(LinkedInVerifyCodeRequest request) {
        String email = normalize(request.email());
        Optional<String> resetToken = resetCodeStore.verifyCode(email, request.code().trim());
        if (resetToken.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Code invalide ou expiré. Demandez un nouveau code.");
        }
        return new LinkedInVerifyCodeResponse(
                "Code vérifié. Choisissez un nouveau mot de passe.",
                resetToken.get()
        );
    }

    @Transactional
    public LinkedInMessageResponse resetPassword(LinkedInResetPasswordRequest request) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Les mots de passe ne correspondent pas.");
        }

        String email = normalize(request.email());
        if (!resetCodeStore.consumeResetToken(email, request.resetToken())) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Session de réinitialisation invalide ou expirée.");
        }

        LinkedInAccountEntity account = accountRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> {
                    LinkedInAccountEntity created = new LinkedInAccountEntity();
                    created.setEmail(email);
                    return created;
                });

        account.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        account.setUpdatedAt(Instant.now());
        accountRepository.save(account);

        return new LinkedInMessageResponse("Votre mot de passe LinkedIn a été mis à jour.");
    }

    static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) {
            return email;
        }
        String local = email.substring(0, at);
        String domain = email.substring(at);
        String visible = local.substring(0, 1);
        return visible + "*".repeat(Math.max(1, local.length() - 1)) + domain;
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
