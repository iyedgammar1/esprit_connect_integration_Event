package com.esprit.social.security;

import com.esprit.social.entity.User;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Utilitaire pour récupérer l'utilisateur connecté depuis le SecurityContext.
 */
@Component
public class SecurityUtils {

    /**
     * Retourne l'utilisateur actuellement authentifié.
     * @throws IllegalStateException si aucun utilisateur authentifié.
     */
    public static User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new IllegalStateException("Aucun utilisateur authentifié");
        }
        return (User) auth.getPrincipal();
    }

    public static Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    public static boolean isAdmin() {
        return getCurrentUser().getRole() == User.Role.ADMIN;
    }
}
