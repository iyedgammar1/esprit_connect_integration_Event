package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.NotificationResponse;
import com.esprit.connect.monitoring.enums.FollowRequestStatus;
import com.esprit.connect.monitoring.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/notifications")
public class NotificationController {
    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<NotificationResponse>>> mine(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Notifications recuperees avec succes", notificationService.findMine(page, size)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> unreadCount() {
        return ResponseEntity.ok(ApiResponse.ok("Nombre de notifications non lues recupere avec succes", notificationService.countUnreadMine()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<NotificationResponse>> markAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Notification marquee comme lue", notificationService.markAsRead(id)));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead() {
        notificationService.markAllAsRead();
        return ResponseEntity.ok(ApiResponse.ok("Notifications marquees comme lues", null));
    }

    @PatchMapping("/{id}/follow/accept")
    public ResponseEntity<ApiResponse<NotificationResponse>> acceptFollow(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Demande follow acceptee",
                notificationService.updateFollowRequestStatus(id, FollowRequestStatus.ACCEPTED)
        ));
    }

    @PatchMapping("/{id}/follow/decline")
    public ResponseEntity<ApiResponse<NotificationResponse>> declineFollow(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Demande follow refusee",
                notificationService.updateFollowRequestStatus(id, FollowRequestStatus.DECLINED)
        ));
    }
}
