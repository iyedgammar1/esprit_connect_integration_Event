package com.espritconnect.modules.admin.controller;

import com.espritconnect.modules.admin.dto.response.AuditLogResponse;
import com.espritconnect.modules.admin.dto.response.DashboardResponse;
import com.espritconnect.modules.admin.service.AdminService;
import com.espritconnect.modules.admin.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminDashboardController {

    private final AdminService adminService;
    private final AuditLogService auditLogService;

    @GetMapping("/dashboard")
    public DashboardResponse getDashboard() {
        return adminService.getDashboardStats();
    }

    @GetMapping("/stats/users")
    public List<DashboardResponse.KpiPoint> getUserStats(@RequestParam(defaultValue = "6") int months) {
        return adminService.getUserStats(months);
    }

    @GetMapping("/stats/engagement")
    public DashboardResponse getEngagementStats() {
        return adminService.getDashboardStats();
    }

    @GetMapping("/audit-logs")
    public Page<AuditLogResponse> getAuditLogs(Pageable pageable) {
        return auditLogService.getAllLogs(pageable);
    }

    @GetMapping("/audit-logs/actor/{actorId}")
    public Page<AuditLogResponse> getLogsByActor(@PathVariable Long actorId, Pageable pageable) {
        return auditLogService.getLogsByActor(actorId, pageable);
    }
}
