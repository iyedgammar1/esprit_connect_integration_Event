package com.espritconnect.modules.admin.service;

import com.espritconnect.modules.admin.dto.request.CreateAnnouncementRequest;
import com.espritconnect.modules.admin.dto.request.CreateReportRequest;
import com.espritconnect.modules.admin.dto.request.ProcessReportRequest;
import com.espritconnect.modules.admin.dto.response.AnnouncementResponse;
import com.espritconnect.modules.admin.dto.response.DashboardResponse;
import com.espritconnect.modules.admin.dto.response.ReportResponse;
import com.espritconnect.modules.admin.entity.Announcement;
import com.espritconnect.modules.admin.entity.DashboardKpi;
import com.espritconnect.modules.admin.entity.Report;
import com.espritconnect.modules.admin.entity.enums.AnnouncementAudience;
import com.espritconnect.modules.admin.entity.enums.ReportStatus;
import com.espritconnect.modules.admin.entity.enums.TargetType;
import com.espritconnect.modules.admin.repository.AnnouncementRepository;
import com.espritconnect.modules.admin.repository.DashboardKpiRepository;
import com.espritconnect.modules.admin.repository.ReportRepository;
import com.espritconnect.modules.auth.entity.User;
import com.espritconnect.modules.auth.entity.enums.UserRole;
import com.espritconnect.modules.auth.entity.enums.UserStatus;
import com.espritconnect.modules.auth.repository.UserRepository;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import com.espritconnect.modules.notification.service.NotificationService;
import com.espritconnect.shared.exception.BusinessException;
import com.espritconnect.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final ReportRepository reportRepository;
    private final AnnouncementRepository announcementRepository;
    private final DashboardKpiRepository dashboardKpiRepository;
    private final NotificationService notificationService;

    // ==========================================================================
    //  DASHBOARD
    // ==========================================================================

    @Override
    @Transactional(readOnly = true)
    public DashboardResponse getDashboardStats() {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.countByStatus(UserStatus.ACTIVE);
        long newUsersWeek = userRepository.countByCreatedAtAfter(LocalDateTime.now().minusWeeks(1));
        long newUsersMonth = userRepository.countByCreatedAtAfter(LocalDateTime.now().minusMonths(1));
        long pendingReports = reportRepository.countByStatus(ReportStatus.PENDING);

        // Les compteurs des autres modules (Posts, Opportunities, Events) seront branches
        // une fois leurs repositories disponibles. Pour l'instant : 0.
        long totalPosts = 0;
        long totalOpportunities = 0;
        long totalEvents = 0;

        double engagementRate = totalUsers == 0 ? 0.0 : ((double) activeUsers / totalUsers) * 100.0;

        return DashboardResponse.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .newUsersThisWeek(newUsersWeek)
                .newUsersThisMonth(newUsersMonth)
                .totalPosts(totalPosts)
                .totalOpportunities(totalOpportunities)
                .totalEvents(totalEvents)
                .pendingReports(pendingReports)
                .engagementRate(Math.round(engagementRate * 100.0) / 100.0)
                .userGrowth(getUserStats(6))
                .postGrowth(new ArrayList<>())
                .build();
    }

    @Override
    @Transactional
    public List<DashboardResponse.KpiPoint> getUserStats(int months) {
        if (months < 1) months = 1;
        if (months > 24) months = 24;
        List<DashboardResponse.KpiPoint> points = new ArrayList<>();
        YearMonth current = YearMonth.now();
        for (int i = months - 1; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            LocalDateTime end = ym.atEndOfMonth().atTime(23, 59, 59);
            long count = userRepository.findAll().stream()
                    .filter(u -> u.getCreatedAt() != null && !u.getCreatedAt().isAfter(end))
                    .count();
            LocalDate snapshotDate = ym.atEndOfMonth();
            points.add(DashboardResponse.KpiPoint.builder()
                    .date(snapshotDate)
                    .value(count)
                    .build());

            String key = "users.cumulative." + ym;
            dashboardKpiRepository.findTopByKpiKeyOrderBySnapshotDateDesc(key).ifPresentOrElse(
                    existing -> {
                        if (!existing.getSnapshotDate().equals(snapshotDate)) {
                            dashboardKpiRepository.save(DashboardKpi.builder()
                                    .kpiKey(key).kpiValue((double) count).snapshotDate(snapshotDate).build());
                        }
                    },
                    () -> dashboardKpiRepository.save(DashboardKpi.builder()
                            .kpiKey(key).kpiValue((double) count).snapshotDate(snapshotDate).build())
            );
        }
        return points;
    }

    // ==========================================================================
    //  REPORTS
    // ==========================================================================

    @Override
    @Transactional(readOnly = true)
    public Page<ReportResponse> getAllReports(ReportStatus status, Pageable pageable) {
        Page<Report> page = (status == null)
                ? reportRepository.findAllByOrderByCreatedAtDesc(pageable)
                : reportRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        return page.map(this::toReportResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ReportResponse> getMyReports(Long reporterId, Pageable pageable) {
        return reportRepository.findByReporterIdOrderByCreatedAtDesc(reporterId, pageable)
                .map(this::toReportResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public ReportResponse getReportById(Long id) {
        return reportRepository.findById(id).map(this::toReportResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Signalement introuvable: id=" + id));
    }

    @Override
    @Transactional
    public ReportResponse createReport(CreateReportRequest dto, Long reporterId) {
        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable: id=" + reporterId));

        if (dto.getTargetType() == TargetType.USER && dto.getTargetId().equals(reporterId)) {
            throw new BusinessException("Impossible de signaler son propre compte");
        }

        boolean duplicate = reportRepository.existsByReporterIdAndTargetTypeAndTargetId(
                reporterId, dto.getTargetType(), dto.getTargetId());
        if (duplicate) {
            throw new BusinessException("Vous avez deja signale ce contenu");
        }

        Report saved = reportRepository.save(Report.builder()
                .reporter(reporter)
                .targetType(dto.getTargetType())
                .targetId(dto.getTargetId())
                .reason(dto.getReason())
                .status(ReportStatus.PENDING)
                .build());
        log.info("Nouveau signalement id={} type={}#{} par user={}",
                saved.getId(), dto.getTargetType(), dto.getTargetId(), reporterId);
        return toReportResponse(saved);
    }

    @Override
    @Transactional
    public ReportResponse processReport(Long id, ProcessReportRequest dto, Long adminId) {
        if (dto.getStatus() == ReportStatus.PENDING) {
            throw new BusinessException("Statut PENDING non autorise lors du traitement");
        }
        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Signalement introuvable: id=" + id));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin introuvable: id=" + adminId));

        report.setStatus(dto.getStatus());
        report.setAdminNote(dto.getAdminNote());
        report.setProcessedBy(admin);
        report.setProcessedAt(LocalDateTime.now());
        Report saved = reportRepository.save(report);

        try {
            notificationService.notify(
                    report.getReporter().getId(),
                    NotificationType.REPORT_PROCESSED,
                    "Signalement traite",
                    "Votre signalement #" + report.getId() + " a ete traite (statut: " + dto.getStatus() + ").",
                    "/app/me/reports");
        } catch (Exception e) {
            log.warn("Notification du signalant impossible: {}", e.getMessage());
        }

        return toReportResponse(saved);
    }

    // ==========================================================================
    //  ANNOUNCEMENTS
    // ==========================================================================

    @Override
    @Transactional
    public AnnouncementResponse createAnnouncement(CreateAnnouncementRequest dto, Long authorId) {
        if (!dto.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new BusinessException("La date d'expiration doit etre dans le futur");
        }
        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("Auteur introuvable: id=" + authorId));

        Announcement saved = announcementRepository.save(Announcement.builder()
                .title(dto.getTitle())
                .body(dto.getBody())
                .audience(dto.getAudience())
                .author(author)
                .expiresAt(dto.getExpiresAt())
                .build());

        notifyAudience(saved);
        return toAnnouncementResponse(saved);
    }

    private void notifyAudience(Announcement announcement) {
        List<UserRole> targetRoles = rolesForAudience(announcement.getAudience());
        try {
            List<User> recipients = userRepository.findByRoles(targetRoles);
            for (User u : recipients) {
                try {
                    notificationService.notify(
                            u.getId(),
                            NotificationType.ANNOUNCEMENT,
                            announcement.getTitle(),
                            announcement.getBody(),
                            "/app/announcements");
                } catch (Exception e) {
                    log.warn("Echec notification annonce a user={}: {}", u.getId(), e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("Echec diffusion annonce id={}: {}", announcement.getId(), e.getMessage());
        }
    }

    private List<UserRole> rolesForAudience(AnnouncementAudience audience) {
        return switch (audience) {
            case ALL -> List.of(UserRole.STUDENT, UserRole.ALUMNI, UserRole.RECRUITER, UserRole.ADMIN);
            case STUDENTS -> List.of(UserRole.STUDENT);
            case ALUMNI -> List.of(UserRole.ALUMNI);
            case RECRUITERS -> List.of(UserRole.RECRUITER);
        };
    }

    @Override
    @Transactional(readOnly = true)
    public List<AnnouncementResponse> getAnnouncementsForUser(String userRole) {
        List<AnnouncementAudience> audiences = new ArrayList<>();
        audiences.add(AnnouncementAudience.ALL);
        if (userRole != null) {
            try {
                UserRole r = UserRole.valueOf(userRole.toUpperCase());
                switch (r) {
                    case STUDENT -> audiences.add(AnnouncementAudience.STUDENTS);
                    case ALUMNI -> audiences.add(AnnouncementAudience.ALUMNI);
                    case RECRUITER -> audiences.add(AnnouncementAudience.RECRUITERS);
                    case ADMIN -> {
                        audiences.add(AnnouncementAudience.STUDENTS);
                        audiences.add(AnnouncementAudience.ALUMNI);
                        audiences.add(AnnouncementAudience.RECRUITERS);
                    }
                }
            } catch (IllegalArgumentException ignored) {
                // role inconnu -> on ne vise que ALL
            }
        }
        return announcementRepository
                .findByAudienceInAndExpiresAtAfterOrderByPublishedAtDesc(audiences, LocalDateTime.now())
                .stream().map(this::toAnnouncementResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AnnouncementResponse> getAllAnnouncements(Pageable pageable) {
        return announcementRepository.findAllByOrderByPublishedAtDesc(pageable).map(this::toAnnouncementResponse);
    }

    @Override
    @Transactional
    public void deleteAnnouncement(Long id) {
        if (!announcementRepository.existsById(id)) {
            throw new ResourceNotFoundException("Annonce introuvable: id=" + id);
        }
        announcementRepository.deleteById(id);
    }

    // ==========================================================================
    //  Mappers
    // ==========================================================================

    private ReportResponse toReportResponse(Report r) {
        User reporter = r.getReporter();
        User processedBy = r.getProcessedBy();
        return ReportResponse.builder()
                .id(r.getId())
                .targetType(r.getTargetType())
                .targetId(r.getTargetId())
                .reason(r.getReason())
                .status(r.getStatus())
                .adminNote(r.getAdminNote())
                .reporterName(reporter == null ? null : reporter.getFullName())
                .reporterEmail(reporter == null ? null : reporter.getEmail())
                .processedByName(processedBy == null ? null : processedBy.getFullName())
                .processedAt(r.getProcessedAt())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private AnnouncementResponse toAnnouncementResponse(Announcement a) {
        User author = a.getAuthor();
        return AnnouncementResponse.builder()
                .id(a.getId())
                .title(a.getTitle())
                .body(a.getBody())
                .audience(a.getAudience())
                .authorName(author == null ? null : author.getFullName())
                .publishedAt(a.getPublishedAt())
                .expiresAt(a.getExpiresAt())
                .build();
    }
}
