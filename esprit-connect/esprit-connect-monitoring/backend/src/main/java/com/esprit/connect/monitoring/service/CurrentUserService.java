package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Method;

@Service
public class CurrentUserService {

    private final AppUserRepository appUserRepository;

    public CurrentUserService(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }

    public AppUser getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()) {
            Object principal = auth.getPrincipal();
            Long userId = principal instanceof Long id ? id : extractUserId(principal);
            if (userId != null) {
                return appUserRepository.findById(userId)
                        .orElseThrow(() -> new ResourceNotFoundException("Utilisateur connecte introuvable id=" + userId));
            }
            if (principal instanceof UserDetails details) {
                return appUserRepository.findByEmailIgnoreCase(details.getUsername())
                        .orElseThrow(() -> new ResourceNotFoundException("Utilisateur connecte introuvable email=" + details.getUsername()));
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Non authentifie.");
    }

    public AppUser resolveUserOrCurrent(Long userId) {
        if (userId == null) {
            return getCurrentUser();
        }
        return appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable avec id " + userId));
    }

    private Long extractUserId(Object principal) {
        if (principal == null) {
            return null;
        }
        try {
            Method method = principal.getClass().getMethod("getId");
            Object value = method.invoke(principal);
            return value instanceof Number number ? number.longValue() : null;
        } catch (ReflectiveOperationException ignored) {
            return null;
        }
    }
}
