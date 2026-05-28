package com.espritconnect.modules.admin.controller;

import com.espritconnect.modules.admin.dto.request.CreateAnnouncementRequest;
import com.espritconnect.modules.admin.dto.response.AnnouncementResponse;
import com.espritconnect.modules.admin.service.AdminService;
import com.espritconnect.shared.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AdminAnnouncementController {

    private final AdminService adminService;
    private final SecurityUtils securityUtils;

    @GetMapping("/announcements")
    @PreAuthorize("isAuthenticated()")
    public List<AnnouncementResponse> getAnnouncementsForUser() {
        return adminService.getAnnouncementsForUser(securityUtils.currentUserRole());
    }

    @GetMapping("/admin/announcements")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<AnnouncementResponse> getAllAnnouncements(Pageable pageable) {
        return adminService.getAllAnnouncements(pageable);
    }

    @PostMapping("/admin/announcements")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public AnnouncementResponse createAnnouncement(@Valid @RequestBody CreateAnnouncementRequest dto) {
        return adminService.createAnnouncement(dto, securityUtils.currentUserId());
    }

    @DeleteMapping("/admin/announcements/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteAnnouncement(@PathVariable Long id) {
        adminService.deleteAnnouncement(id);
        return ResponseEntity.noContent().build();
    }
}
