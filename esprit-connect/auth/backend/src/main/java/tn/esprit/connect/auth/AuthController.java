package tn.esprit.connect.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.auth.dto.LoginRequest;
import tn.esprit.connect.auth.dto.LoginResponse;
import tn.esprit.connect.auth.dto.RegisterRequest;
import tn.esprit.connect.security.JwtService;
import tn.esprit.connect.mail.MailNotificationService;
import tn.esprit.connect.registration.PrehashedPasswordStore;
import tn.esprit.connect.registration.RegistrationDraftStore;
import tn.esprit.connect.user.AccountStatus;
import tn.esprit.connect.user.RoleName;
import tn.esprit.connect.user.UserEntity;
import tn.esprit.connect.user.UserRepository;
import tn.esprit.connect.user.UserService;
import tn.esprit.connect.user.dto.UserResponse;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserService userService;
    private final AuthService authService;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final MailNotificationService mailService;
    private final RegistrationDraftStore draftStore;
    private final PrehashedPasswordStore passwordStore;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @org.springframework.beans.factory.annotation.Value("${app.frontend-url}")
    private String frontendUrl;

    public AuthController(UserService userService,
                          AuthService authService,
                          UserRepository userRepository,
                          JwtService jwtService,
                          MailNotificationService mailService,
                          RegistrationDraftStore draftStore,
                          PrehashedPasswordStore passwordStore,
                          org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.authService = authService;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.mailService = mailService;
        this.draftStore = draftStore;
        this.passwordStore = passwordStore;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** Sends (or resends) the alumni registration verification email and stores the draft server-side. */
    public record RegistrationEmailRequest(
            @NotBlank String email, @NotBlank String firstName, String lastName,
            String role, String password,
            String dateOfBirth, String institution, String promo, String profilePhotoUrl) {}

    @PostMapping("/request-registration-email")
    public Map<String, String> requestRegistrationEmail(@Valid @RequestBody RegistrationEmailRequest req) {
        String email = req.email().trim().toLowerCase();
        String token = jwtService.generateEmailVerificationToken(email);
        String link  = frontendUrl + "/register?continueToken=" + token;

        String hash = (req.password() != null && !req.password().isBlank())
                ? passwordEncoder.encode(req.password())
                : null;

        draftStore.saveDraft(token, draftStore.buildEntry(
                req.role(), req.firstName(), req.lastName(), email,
                req.dateOfBirth(), req.institution(), req.promo(), req.profilePhotoUrl(), hash));

        boolean sent = mailService.sendRegistrationVerification(req.email(), req.firstName(), link);
        if (!sent) {
            org.slf4j.LoggerFactory.getLogger(AuthController.class)
                    .info("[DEV] Registration verification link for {}: {}", email, link);
        }
        return Map.of("message", sent ? "Email envoyé." : "Email non configuré — lien dans les logs serveur.");
    }

    /** Called when the user clicks the email link — returns draft data + a one-time passwordRef. */
    @GetMapping("/retrieve-registration-draft")
    public Map<String, String> retrieveRegistrationDraft(@RequestParam @NotBlank String token) {
        try {
            var claims = jwtService.validateAndExtract(token);
            if (!"email-verify".equals(claims.get("purpose", String.class))) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Token invalide.");
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Lien expiré ou invalide.");
        }
        RegistrationDraftStore.DraftEntry draft = draftStore.getDraftAndConsume(token);
        if (draft == null) {
            throw new ResponseStatusException(HttpStatus.GONE, "Session expirée. Veuillez recommencer l'inscription.");
        }
        var result = new java.util.HashMap<String, String>();
        result.put("email",          orEmpty(draft.email()));
        result.put("firstName",      orEmpty(draft.firstName()));
        result.put("lastName",       orEmpty(draft.lastName()));
        result.put("role",           draft.role() != null ? draft.role() : "ALUMNI");
        result.put("dateOfBirth",    orEmpty(draft.dateOfBirth()));
        result.put("institution",    orEmpty(draft.institution()));
        result.put("promo",          orEmpty(draft.promo()));
        result.put("profilePhotoUrl",orEmpty(draft.profilePhotoUrl()));
        if (draft.passwordHash() != null) {
            result.put("passwordRef", passwordStore.store(draft.passwordHash()));
        }
        return result;
    }

    private static String orEmpty(String v) { return v != null ? v : ""; }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        RoleName role = userService.resolveRole(request, null);
        UserResponse created = userService.register(request, role);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        long userId = (Long) auth.getPrincipal();
        return userRepository.findById(userId)
                .map(u -> ResponseEntity.ok(UserResponse.from(u)))
                .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record RefreshResponse(String tokenType, String accessToken, long expiresInMs) {}

    @PostMapping("/refresh")
    public RefreshResponse refresh(@Valid @RequestBody RefreshRequest req) {
        try {
            var claims = jwtService.validateAndExtract(req.refreshToken());
            Number userId = (Number) claims.get("userId");
            UserEntity user = userRepository.findById(userId.longValue())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
            String newToken = jwtService.generateToken(user);
            return new RefreshResponse("Bearer", newToken, jwtService.getExpirationMs());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token invalide ou expiré.");
        }
    }

    /** Validates the email-verification token emitted during alumni registration (no user account yet). */
    public record VerifyRegistrationEmailRequest(@NotBlank String token) {}

    @PostMapping("/verify-registration-email")
    public Map<String, String> verifyRegistrationEmail(@Valid @RequestBody VerifyRegistrationEmailRequest req) {
        try {
            var claims = jwtService.validateAndExtract(req.token());
            String purpose = claims.get("purpose", String.class);
            if (!"email-verify".equals(purpose)) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Token invalide.");
            }
            return Map.of("email", claims.getSubject(), "message", "Email vérifié.");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Lien expiré ou invalide.");
        }
    }

    public record VerifyEmailRequest(@NotBlank String token) {}

    @PostMapping("/verify-email")
    @Transactional
    public Map<String, String> verifyEmail(@Valid @RequestBody VerifyEmailRequest req) {
        try {
            var claims = jwtService.validateAndExtract(req.token());
            String purpose = claims.get("purpose", String.class);
            if (!"email-verify".equals(purpose)) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Token invalide.");
            }
            Number userId = (Number) claims.get("userId");
            UserEntity user = userRepository.findById(userId.longValue())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));
            user.setEmailVerified(true);
            if (user.getStatus() == AccountStatus.PENDING) {
                user.setStatus(AccountStatus.PENDING_ADMIN_REVIEW);
            }
            userRepository.save(user);
            return Map.of(
                    "message", "Email vérifié avec succès.",
                    "timestamp", Instant.now().toString()
            );
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Lien de vérification invalide ou expiré.");
        }
    }
}
