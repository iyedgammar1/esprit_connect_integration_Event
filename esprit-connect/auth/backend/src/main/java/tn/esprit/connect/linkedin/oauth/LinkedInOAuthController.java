package tn.esprit.connect.linkedin.oauth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.connect.auth.AuthService;
import tn.esprit.connect.auth.dto.LoginResponse;
import tn.esprit.connect.linkedin.oauth.dto.LinkedInTokenResponse;
import tn.esprit.connect.linkedin.oauth.dto.LinkedInUserInfo;
import tn.esprit.connect.user.UserEntity;
import tn.esprit.connect.user.UserService;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/auth/linkedin")
public class LinkedInOAuthController {

    private static final Logger log = LoggerFactory.getLogger(LinkedInOAuthController.class);

    private final LinkedInOAuthService oauthService;
    private final LinkedInStateStore stateStore;
    private final LinkedInRegistrationDraftStore draftStore;
    private final UserService userService;
    private final AuthService authService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Value("${app.linkedin.client-id}")
    private String linkedInClientId;

    public LinkedInOAuthController(LinkedInOAuthService oauthService,
                                   LinkedInStateStore stateStore,
                                   LinkedInRegistrationDraftStore draftStore,
                                   UserService userService,
                                   AuthService authService) {
        this.oauthService = oauthService;
        this.stateStore = stateStore;
        this.draftStore = draftStore;
        this.userService = userService;
        this.authService = authService;
    }

    /**
     * Step 1 — redirect browser to LinkedIn authorization page.
     * Optional {@code intent=register} triggers the registration draft flow instead of login.
     * In dev mode (placeholder client-id), the OAuth flow is simulated locally.
     */
    @GetMapping
    public ResponseEntity<Void> initiateLogin(
            @RequestParam(required = false) String intent) {
        if (isDevMode()) {
            return devSimulateCallback(intent, false);
        }
        String state = stateStore.generateState(intent);
        String authUrl = oauthService.buildAuthorizationUrl(state);
        return redirect(authUrl);
    }

    /**
     * Force re-authentication (switch account) before starting an OAuth flow.
     * Passes {@code prompt=login} to LinkedIn so the user can pick a different account.
     * In dev mode, behaves identically to initiateLogin.
     */
    @GetMapping("/switch-account")
    public ResponseEntity<Void> switchAccount(
            @RequestParam(required = false) String intent) {
        if (isDevMode()) {
            return devSimulateCallback(intent, true);
        }
        String state = stateStore.generateState(intent);
        String authUrl = oauthService.buildAuthorizationUrl(state) + "&prompt=login";
        return redirect(authUrl);
    }

    /** Step 2 — LinkedIn redirects here after user grants permission */
    @GetMapping("/callback")
    public ResponseEntity<Void> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error) {

        if (error != null || code == null) {
            log.warn("LinkedIn OAuth error: {}", error);
            return redirect(frontendUrl + "/login?error=linkedin_denied");
        }

        String intent = stateStore.consumeState(state);
        if (intent == null) {
            log.warn("Invalid or expired OAuth state: {}", state);
            return redirect(frontendUrl + "/login?error=linkedin_invalid_state");
        }

        try {
            LinkedInTokenResponse tokenResponse = oauthService.exchangeCodeForToken(code);
            LinkedInUserInfo userInfo = oauthService.fetchUserInfo(tokenResponse.accessToken());

            if ("register".equals(intent)) {
                String embeddedPhoto = downloadPhotoAsBase64(userInfo.picture());
                String draftToken = draftStore.createDraft(
                        userInfo.sub(),
                        userInfo.email(),
                        userInfo.givenName() != null ? userInfo.givenName() : "",
                        userInfo.familyName() != null ? userInfo.familyName() : "",
                        embeddedPhoto != null ? embeddedPhoto : userInfo.picture()
                );
                return redirect(frontendUrl + "/register?linkedinDraft=" + draftToken);
            }

            UserEntity user = userService.findOrCreateFromLinkedIn(userInfo);
            LoginResponse loginResponse = authService.loginFromLinkedIn(user);

            String successUrl = frontendUrl + "/auth/success"
                    + "?token=" + loginResponse.accessToken()
                    + "&expiresIn=" + loginResponse.expiresInMs();
            return redirect(successUrl);

        } catch (Exception ex) {
            log.error("LinkedIn callback error", ex);
            return redirect(frontendUrl + "/login?error=linkedin_error");
        }
    }

    /**
     * Frontend calls this after being redirected to /register?linkedinDraft=TOKEN
     * to retrieve the pre-filled profile data from the OAuth session.
     */
    @GetMapping("/registration-draft")
    public ResponseEntity<?> getRegistrationDraft(@RequestParam String token) {
        LinkedInRegistrationDraftStore.DraftEntry draft = draftStore.getDraft(token);
        if (draft == null) {
            return ResponseEntity.status(HttpStatus.GONE)
                    .body(Map.of("message", "Session LinkedIn expirée. Reconnectez-vous avec LinkedIn."));
        }
        return ResponseEntity.ok(Map.of(
                "providerId", draft.providerId(),
                "email", draft.email(),
                "firstName", draft.firstName(),
                "lastName", draft.lastName(),
                "pictureUrl", draft.pictureUrl() != null ? draft.pictureUrl() : ""
        ));
    }

    private ResponseEntity<Void> redirect(String url) {
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, url)
                .build();
    }

    /**
     * Downloads a remote image (e.g. LinkedIn CDN photo) and returns it as a
     * base64 data URL so it is stored permanently and never expires.
     * Returns null on any error (caller falls back to the original URL).
     */
    private String downloadPhotoAsBase64(String photoUrl) {
        if (photoUrl == null || photoUrl.isBlank()) return null;
        try {
            HttpClient client = HttpClient.newBuilder()
                    .followRedirects(HttpClient.Redirect.NORMAL)
                    .build();
            HttpRequest req = HttpRequest.newBuilder(URI.create(photoUrl))
                    .GET()
                    .build();
            HttpResponse<byte[]> resp = client.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (resp.statusCode() != 200) return null;
            String contentType = resp.headers().firstValue("content-type")
                    .orElse("image/jpeg")
                    .split(";")[0].trim();
            if (!contentType.startsWith("image/")) return null;
            String b64 = Base64.getEncoder().encodeToString(resp.body());
            return "data:" + contentType + ";base64," + b64;
        } catch (Exception e) {
            log.warn("Could not download LinkedIn photo: {}", e.getMessage());
            return null;
        }
    }

    /** True when real LinkedIn credentials have not been configured. */
    private boolean isDevMode() {
        return "YOUR_CLIENT_ID".equals(linkedInClientId) || linkedInClientId == null || linkedInClientId.isBlank();
    }

    /**
     * Dev-mode shortcut: skip LinkedIn entirely.
     * For intent=register → creates a draft with mock data and redirects to /register.
     * For login → creates/finds a dev LinkedIn user and redirects to /auth/success.
     */
    private ResponseEntity<Void> devSimulateCallback(String intent, boolean switchAccount) {
        log.info("[DEV MODE] Simulating LinkedIn OAuth (no real credentials configured). intent={}", intent);

        LinkedInUserInfo mockUser = new LinkedInUserInfo(
                "dev-linkedin-id-001",
                "dev.linkedin@esprit.tn",
                "Dev",
                "LinkedIn",
                null,
                true
        );

        if ("register".equals(intent)) {
            String draftToken = draftStore.createDraft(
                    mockUser.sub(),
                    mockUser.email(),
                    mockUser.givenName(),
                    mockUser.familyName(),
                    mockUser.picture()
            );
            return redirect(frontendUrl + "/register?linkedinDraft=" + draftToken);
        }

        try {
            UserEntity user = userService.findOrCreateFromLinkedIn(mockUser);
            LoginResponse loginResponse = authService.loginFromLinkedIn(user);
            String successUrl = frontendUrl + "/auth/success"
                    + "?token=" + loginResponse.accessToken()
                    + "&expiresIn=" + loginResponse.expiresInMs();
            return redirect(successUrl);
        } catch (Exception ex) {
            log.error("[DEV MODE] LinkedIn simulation error", ex);
            return redirect(frontendUrl + "/login?error=linkedin_error");
        }
    }
}
