package com.espritconnect.modules.admin.controller;

import com.espritconnect.modules.admin.dto.request.CreateReportRequest;
import com.espritconnect.modules.admin.dto.request.ProcessReportRequest;
import com.espritconnect.modules.admin.dto.response.ReportResponse;
import com.espritconnect.modules.admin.entity.enums.ReportStatus;
import com.espritconnect.modules.admin.service.AdminService;
import com.espritconnect.shared.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AdminReportController {

    private final AdminService adminService;
    private final SecurityUtils securityUtils;

    @PostMapping("/reports")
    @PreAuthorize("isAuthenticated()")
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse createReport(@Valid @RequestBody CreateReportRequest dto) {
        return adminService.createReport(dto, securityUtils.currentUserId());
    }

    @GetMapping("/me/reports")
    @PreAuthorize("isAuthenticated()")
    public Page<ReportResponse> getMyReports(Pageable pageable) {
        return adminService.getMyReports(securityUtils.currentUserId(), pageable);
    }

    @GetMapping("/admin/reports")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<ReportResponse> getAllReports(@RequestParam(required = false) ReportStatus status,
                                              Pageable pageable) {
        return adminService.getAllReports(status, pageable);
    }

    @GetMapping("/admin/reports/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ReportResponse getReportById(@PathVariable Long id) {
        return adminService.getReportById(id);
    }

    @PatchMapping("/admin/reports/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ReportResponse processReport(@PathVariable Long id,
                                        @Valid @RequestBody ProcessReportRequest dto) {
        return adminService.processReport(id, dto, securityUtils.currentUserId());
    }
}
