package com.esprit.social.controller;

import com.esprit.social.dto.response.NotificationResponse;
import com.esprit.social.security.SecurityUtils;
import com.esprit.social.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public List<NotificationResponse> getMyNotifications(@RequestParam(defaultValue = "0") int page) {
        return notificationService.getMyNotifications(SecurityUtils.getCurrentUserId(), page);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount() {
        return notificationService.getUnreadCount(SecurityUtils.getCurrentUserId());
    }

    @PutMapping("/read-all")
    public void markAllRead() {
        notificationService.markAllRead(SecurityUtils.getCurrentUserId());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        notificationService.delete(SecurityUtils.getCurrentUserId(), id);
    }
}
