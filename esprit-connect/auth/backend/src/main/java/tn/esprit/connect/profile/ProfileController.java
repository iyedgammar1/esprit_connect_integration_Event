package tn.esprit.connect.profile;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.profile.dto.ProfileResponse;
import tn.esprit.connect.profile.dto.UpdateProfileRequest;
import tn.esprit.connect.user.UserEntity;
import tn.esprit.connect.user.UserRepository;

@RestController
@RequestMapping("/me")
public class ProfileController {

    private final UserRepository userRepository;

    public ProfileController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/profile")
    public ProfileResponse getProfile(Authentication auth) {
        return ProfileResponse.from(currentUser(auth));
    }

    @PutMapping("/profile")
    @Transactional
    public ProfileResponse updateProfile(Authentication auth, @Valid @RequestBody UpdateProfileRequest body) {
        UserEntity user = currentUser(auth);
        user.setFirstName(body.firstName().trim());
        user.setLastName(body.lastName().trim());
        user.setPromo(trimOrNull(body.promo()));
        user.setSkills(trimOrNull(body.skills()));
        user.setBio(trimOrNull(body.bio()));
        if (body.avatarUrl() != null && !body.avatarUrl().isBlank()) {
            user.setAvatarUrl(body.avatarUrl());
        }
        user.setVisibility(body.visibility());
        user.setLinkedinUrl(trimOrNull(body.linkedinUrl()));
        user.setCvUrl(trimOrNull(body.cvUrl()));
        return ProfileResponse.from(userRepository.save(user));
    }

    private UserEntity currentUser(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof Long userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise.");
        }
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));
    }

    private static String trimOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
