package com.espritconnect.modules.admin.service;

import com.espritconnect.modules.admin.dto.request.CreateAnnouncementRequest;
import com.espritconnect.modules.admin.dto.request.CreateReportRequest;
import com.espritconnect.modules.admin.dto.request.ProcessReportRequest;
import com.espritconnect.modules.admin.dto.response.AnnouncementResponse;
import com.espritconnect.modules.admin.dto.response.DashboardResponse;
import com.espritconnect.modules.admin.dto.response.ReportResponse;
import com.espritconnect.modules.admin.entity.enums.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface AdminService {

    DashboardResponse getDashboardStats();

    List<DashboardResponse.KpiPoint> getUserStats(int months);

    Page<ReportResponse> getAllReports(ReportStatus status, Pageable pageable);

    Page<ReportResponse> getMyReports(Long reporterId, Pageable pageable);

    ReportResponse getReportById(Long id);

    ReportResponse createReport(CreateReportRequest dto, Long reporterId);

    ReportResponse processReport(Long id, ProcessReportRequest dto, Long adminId);

    AnnouncementResponse createAnnouncement(CreateAnnouncementRequest dto, Long authorId);

    List<AnnouncementResponse> getAnnouncementsForUser(String userRole);

    Page<AnnouncementResponse> getAllAnnouncements(Pageable pageable);

    void deleteAnnouncement(Long id);
}
