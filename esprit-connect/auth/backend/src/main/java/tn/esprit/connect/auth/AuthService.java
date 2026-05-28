package tn.esprit.connect.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.auth.dto.LoginRequest;
import tn.esprit.connect.auth.dto.LoginResponse;
import tn.esprit.connect.security.JwtService;
import tn.esprit.connect.user.AccountStatus;
import tn.esprit.connect.user.UserEntity;
import tn.esprit.connect.user.UserRepository;
import tn.esprit.connect.user.dto.UserResponse;

import java.time.Instant;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> {
                    log.warn("Login refusé — email inconnu: {}", email);
                    return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides.");
                });

        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()) {
            log.warn("Login refusé — pas de mot de passe local pour: {}", email);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Ce compte utilise la connexion LinkedIn. Veuillez vous connecter via LinkedIn.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Login refusé — mot de passe incorrect pour: {} (role={}, status={})",
                    email, user.getRole(), user.getStatus());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides.");
        }

        if (user.getStatus() != AccountStatus.ACTIVE) {
            log.warn("Login refusé — compte non actif: {} status={}", email, user.getStatus());
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Compte non actif. Votre inscription est en cours de validation.");
        }

        user.setLastLogin(Instant.now());
        userRepository.save(user);

        String token = jwtService.generateToken(user);
        return new LoginResponse(
                "Bearer",
                token,
                token,
                jwtService.getExpirationMs(),
                UserResponse.from(user)
        );
    }

    public LoginResponse loginFromLinkedIn(UserEntity user) {
        user.setLastLogin(Instant.now());
        userRepository.save(user);
        String token = jwtService.generateToken(user);
        return new LoginResponse(
                "Bearer",
                token,
                token,
                jwtService.getExpirationMs(),
                UserResponse.from(user)
        );
    }
}
