package com.esprit.social.security;

import com.esprit.social.entity.User;
import com.esprit.social.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        final String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        final String jwt = authHeader.substring(7);

        try {
            final String userEmail = jwtService.extractUsername(jwt);

            if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                User user = userRepository.findByEmail(userEmail).orElseGet(() -> {
                    // SSO: l'utilisateur est authentifie par esprit-connect-api mais
                    // n'existe pas encore localement. On l'auto-provisionne a partir du JWT.
                    Claims claims = jwtService.extractClaim(jwt, c -> c);
                    String roleClaim = claims.get("role", String.class);
                    User.Role role;
                    try {
                        role = roleClaim != null ? User.Role.valueOf(roleClaim) : User.Role.STUDENT;
                    } catch (IllegalArgumentException e) {
                        role = User.Role.STUDENT;
                    }
                    User newUser = User.builder()
                            .email(userEmail)
                            .fullName(userEmail.contains("@") ? userEmail.substring(0, userEmail.indexOf('@')) : userEmail)
                            .password("__SSO__")
                            .role(role)
                            .build();
                    return userRepository.save(newUser);
                });

                if (jwtService.isTokenValid(jwt, user)) {
                    var authToken = new UsernamePasswordAuthenticationToken(
                            user, null, user.getAuthorities());
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (Exception ignored) {
            // Token invalide – on continue sans authentification
        }

        filterChain.doFilter(request, response);
    }
}
