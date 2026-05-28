package tn.esprit.connect.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class MailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(MailNotificationService.class);

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${app.mail.from:noreply@espritconnect.tn}")
    private String fromAddress;

    public MailNotificationService(@Autowired(required = false) JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    /**
     * Sends a password-reset OTP for main (local) accounts.
     * @return true if the email was handed off to SMTP.
     */
    public boolean sendOtpResetCode(String toEmail, String code, int validMinutes) {
        if (!mailEnabled || mailSender == null) {
            log.warn("E-mail NON envoyé (app.mail.enabled=false). OTP pour {} : {} (valide {} min)",
                    toEmail, code, validMinutes);
            return false;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(toEmail);
            message.setSubject("Votre code de vérification — Esprit Connect");
            message.setText(buildOtpBody(code, validMinutes));
            mailSender.send(message);
            log.info("Code OTP envoyé à {}", toEmail);
            return true;
        } catch (Exception ex) {
            log.error("Échec envoi OTP à {}. Code de secours : {} (valide {} min)", toEmail, code, validMinutes, ex);
            return false;
        }
    }

    /**
     * @return true if the message was handed off to SMTP; false if only logged (mail disabled / misconfigured).
     */
    public boolean sendLinkedInResetCode(String toEmail, String code, int validMinutes) {
        if (!mailEnabled || mailSender == null) {
            log.warn(
                    "E-mail NON envoyé (app.mail.enabled=false). Code LinkedIn pour {} : {} (valide {} min)",
                    toEmail, code, validMinutes);
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(toEmail);
            message.setSubject("Votre code de vérification LinkedIn — Esprit Connect");
            message.setText(buildBody(code, validMinutes));
            mailSender.send(message);
            log.info("Code de vérification LinkedIn envoyé par e-mail à {}", toEmail);
            return true;
        } catch (Exception ex) {
            log.error(
                    "Échec envoi e-mail à {}. Code de secours dans les logs : {} (valide {} min)",
                    toEmail, code, validMinutes, ex);
            return false;
        }
    }

    private static String buildOtpBody(String code, int validMinutes) {
        return """
                Bonjour,

                Voici votre code de vérification pour réinitialiser votre mot de passe Esprit Connect :

                %s

                Ce code est valable %d minutes.

                Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.

                — Esprit Connect
                """.formatted(code, validMinutes);
    }

    /**
     * Sends a registration confirmation email with a verification link.
     * Used after alumni/recruiter registration to verify their email before admin review.
     * @return true if the email was handed off to SMTP; false if only logged.
     */
    public boolean sendRegistrationVerification(String toEmail, String firstName, String verifyLink) {
        if (!mailEnabled || mailSender == null) {
            log.warn("[MAIL DISABLED] Verification link for {} : {}", toEmail, verifyLink);
            return false;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromAddress);
            msg.setTo(toEmail);
            msg.setSubject("Verify your attempt to register on Esprit Connect");
            msg.setText(buildRegistrationVerificationBody(firstName, verifyLink));
            mailSender.send(msg);
            log.info("Registration verification email sent to {}", toEmail);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send registration verification to {}: {}", toEmail, ex.getMessage());
            return false;
        }
    }

    private static String buildRegistrationVerificationBody(String firstName, String verifyLink) {
        return """
                Hi %s,

                You are receiving this email to verify your attempt to register on Esprit Connect.
                In order to verify your email address, please click on the following link:

                %s

                Thank you,
                Esprit Connect Team
                """.formatted(firstName, verifyLink);
    }

    private static String buildBody(String code, int validMinutes) {
        return """
                Bonjour,

                Voici votre code de vérification LinkedIn pour Esprit Connect :

                %s

                Ce code est valable %d minutes.

                Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.

                — Esprit Connect
                """.formatted(code, validMinutes);
    }
}
