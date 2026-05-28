package com.esprit.connect.monitoring.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitingFilter extends OncePerRequestFilter {
    private final int maxRequests;
    private final long windowMillis;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    public RateLimitingFilter(
            @Value("${app.security.rate-limit.max-requests:180}") int maxRequests,
            @Value("${app.security.rate-limit.window-seconds:60}") long windowSeconds) {
        this.maxRequests = maxRequests;
        this.windowMillis = windowSeconds * 1000L;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return "OPTIONS".equalsIgnoreCase(request.getMethod()) || !request.getRequestURI().startsWith("/api/monitoring/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String key = keyFor(request);
        long now = Instant.now().toEpochMilli();
        WindowCounter counter = counters.compute(key, (ignored, existing) -> {
            if (existing == null || now - existing.windowStartedAt > windowMillis) {
                return new WindowCounter(now, 1);
            }
            existing.count += 1;
            return existing;
        });
        if (counter.count > maxRequests) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write("{\"success\":false,\"message\":\"Trop de requetes. Reessayez dans quelques instants.\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private String keyFor(HttpServletRequest request) {
        String currentUser = request.getHeader("X-USER-ID");
        String actor = currentUser == null || currentUser.isBlank() ? request.getRemoteAddr() : "user:" + currentUser.trim();
        return actor + ":" + request.getMethod() + ":" + request.getRequestURI();
    }

    private static class WindowCounter {
        private final long windowStartedAt;
        private int count;

        private WindowCounter(long windowStartedAt, int count) {
            this.windowStartedAt = windowStartedAt;
            this.count = count;
        }
    }
}
