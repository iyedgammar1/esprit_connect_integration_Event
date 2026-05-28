package com.espritconnect.modules.notification.controller;

import com.espritconnect.modules.notification.dto.request.UpdatePreferencesRequest;
import com.espritconnect.modules.notification.dto.response.NotificationPreferenceResponse;
import com.espritconnect.modules.notification.dto.response.NotificationResponse;
import com.espritconnect.modules.notification.service.NotificationService;
import com.espritconnect.shared.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class NotificationController {

    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;

    @GetMapping("/notifications")
    public ResponseEntity<Page<NotificationResponse>> getMyNotifications(Pageable pageable) {
        Long userId = securityUtils.currentUserId();
        Page<NotificationResponse> page = notificationService.getMyNotifications(userId, pageable);
        long unread = notificationService.countUnread(userId);
        return ResponseEntity.ok().header("X-Unread-Count", String.valueOf(unread)).body(page);
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> countUnread() {
        return Map.of("count", notificationService.countUnread(securityUtils.currentUserId()));
    }

    @PatchMapping("/notifications/{id}/read")
    public NotificationResponse markAsRead(@PathVariable Long id) {
        return notificationService.markAsRead(id, securityUtils.currentUserId());
    }

    @PatchMapping("/notifications/read-all")
    public ResponseEntity<Void> markAllAsRead() {
        notificationService.markAllAsRead(securityUtils.currentUserId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/notifications/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id) {
        notificationService.deleteNotification(id, securityUtils.currentUserId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/preferences")
    public NotificationPreferenceResponse getPreferences() {
        return notificationService.getPreferences(securityUtils.currentUserId());
    }

    @PutMapping("/preferences")
    public NotificationPreferenceResponse updatePreferences(@Valid @RequestBody UpdatePreferencesRequest dto) {
        return notificationService.updatePreferences(securityUtils.currentUserId(), dto);
    }
}
