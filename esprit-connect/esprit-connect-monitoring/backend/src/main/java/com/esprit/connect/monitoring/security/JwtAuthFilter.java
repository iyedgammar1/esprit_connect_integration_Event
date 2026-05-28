package com.esprit.connect.monitoring.security;

import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.enums.UserRole;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final SecretKey key;
    private final AppUserRepository appUserRepository;

    public JwtAuthFilter(
            @Value("${app.jwt.secret}") String secret,
            AppUserRepository appUserRepository) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.appUserRepository = appUserRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String token = extractToken(request);
        if (token != null) {
            try {
                Claims claims = Jwts.parser()
                        .verifyWith(key)
                        .build()
                        .parseSignedClaims(token)
                        .getPayload();

                String email = claims.getSubject();
                String roleStr = claims.get("role", String.class);

                AppUser appUser = findOrCreate(email, roleStr);

                var auth = new UsernamePasswordAuthenticationToken(
                        appUser.getId(),
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + resolveRole(roleStr).name()))
                );
                SecurityContextHolder.getContext().setAuthentication(auth);

            } catch (JwtException | IllegalArgumentException ignored) {
                // token invalide → request non authentifiée
            }
        }
        chain.doFilter(request, response);
    }

    private String extractToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }

    private AppUser findOrCreate(String email, String roleStr) {
        return appUserRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            AppUser u = new AppUser();
            u.setEmail(email);
            String[] parts = email.split("@")[0].split("\\.");
            u.setFirstName(capitalize(parts[0]));
            u.setLastName(parts.length > 1 ? capitalize(parts[1]) : "");
            u.setRole(resolveRole(roleStr));
            return appUserRepository.save(u);
        });
    }

    private UserRole resolveRole(String roleStr) {
        if (roleStr == null) return UserRole.STUDENT;
        return switch (roleStr.toUpperCase()) {
            case "ADMIN" -> UserRole.ADMIN;
            case "TEACHER", "TEACHER_STAFF" -> UserRole.TEACHER_STAFF;
            case "ALUMNI" -> UserRole.ALUMNI;
            case "RECRUITER" -> UserRole.RECRUITER;
            default -> UserRole.STUDENT;
        };
    }

    private String capitalize(String s) {
        if (s == null || s.isEmpty()) return s;
        return Character.toUpperCase(s.charAt(0)) + s.substring(1).toLowerCase();
    }
}
