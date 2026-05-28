package com.espritconnect.shared.audit;

import com.espritconnect.modules.admin.service.AuditLogService;
import com.espritconnect.modules.auth.entity.User;
import com.espritconnect.modules.auth.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.reflect.Method;

/**
 * Intercepte les methodes annotees @Auditable et logue automatiquement
 * dans la table audit_logs (acteur, action, entite, IP).
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class AuditAspect {

    private final AuditLogService auditLogService;
    private final UserRepository userRepository;

    @Around("@annotation(com.espritconnect.shared.audit.Auditable)")
    public Object auditMethod(ProceedingJoinPoint joinPoint) throws Throwable {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        Auditable auditable = method.getAnnotation(Auditable.class);

        Long actorId = currentUserId();
        String ip = currentIpAddress();
        String entityType = auditable.entityType().isBlank()
                ? signature.getDeclaringType().getSimpleName()
                : auditable.entityType();

        try {
            Object result = joinPoint.proceed();
            try {
                auditLogService.log(actorId, auditable.action(), entityType, null,
                        "Method=" + method.getName() + " status=SUCCESS", ip);
            } catch (Exception logEx) {
                log.warn("Failed to write audit log (success path)", logEx);
            }
            return result;
        } catch (Throwable t) {
            try {
                auditLogService.log(actorId, auditable.action(), entityType, null,
                        "Method=" + method.getName() + " status=ERROR error=" + t.getClass().getSimpleName(), ip);
            } catch (Exception logEx) {
                log.warn("Failed to write audit log (error path)", logEx);
            }
            throw t;
        }
    }

    private Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        String email = auth.getName();
        return userRepository.findByEmail(email).map(User::getId).orElse(null);
    }

    private String currentIpAddress() {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs == null) return null;
        HttpServletRequest req = attrs.getRequest();
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
