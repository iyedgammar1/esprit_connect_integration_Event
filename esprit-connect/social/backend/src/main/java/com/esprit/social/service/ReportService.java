package com.esprit.social.service;

import com.esprit.social.dto.request.ReportRequest;
import com.esprit.social.dto.response.PageResponse;
import com.esprit.social.dto.response.ReportResponse;
import com.esprit.social.entity.*;
import com.esprit.social.exception.BadRequestException;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.mapper.SocialMapper;
import com.esprit.social.repository.*;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ReportService {

    private final ReportRepository reportRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final SocialMapper mapper;

    // =========================================================
    //  Signaler un Post
    // =========================================================

    public ReportResponse reportPost(Long postId, ReportRequest req) {
        User currentUser = SecurityUtils.getCurrentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        // Un utilisateur ne peut pas signaler son propre post
        if (post.getAuthor().getId().equals(currentUser.getId())) {
            throw new BadRequestException("Vous ne pouvez pas signaler votre propre publication");
        }
        // Vérifier le doublon
        if (reportRepository.existsByReporterIdAndPostId(currentUser.getId(), postId)) {
            throw new BadRequestException("Vous avez déjà signalé ce post");
        }

        Report report = Report.builder()
                .reporter(currentUser)
                .post(post)
                .reason(req.getReason())
                .description(req.getDescription())
                .build();

        return mapper.toReportResponse(reportRepository.save(report));
    }

    // =========================================================
    //  Signaler un Comment
    // =========================================================

    public ReportResponse reportComment(Long postId, Long commentId, ReportRequest req) {
        User currentUser = SecurityUtils.getCurrentUser();

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire", commentId));

        if (comment.getAuthor().getId().equals(currentUser.getId())) {
            throw new BadRequestException("Vous ne pouvez pas signaler votre propre commentaire");
        }
        if (reportRepository.existsByReporterIdAndCommentId(currentUser.getId(), commentId)) {
            throw new BadRequestException("Vous avez déjà signalé ce commentaire");
        }

        Report report = Report.builder()
                .reporter(currentUser)
                .comment(comment)
                .reason(req.getReason())
                .description(req.getDescription())
                .build();

        return mapper.toReportResponse(reportRepository.save(report));
    }

    // =========================================================
    //  ADMIN – Lire les signalements + modération
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getPendingReports(int page, int size) {
        Page<Report> pageResult = reportRepository
                .findByStatusOrderByCreatedAtDesc(Report.ReportStatus.PENDING, PageRequest.of(page, size));
        List<ReportResponse> content = pageResult.getContent().stream()
                .map(mapper::toReportResponse)
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public ReportResponse resolveReport(Long reportId, Report.ReportStatus newStatus) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Signalement", reportId));

        User admin = SecurityUtils.getCurrentUser();
        report.setStatus(newStatus);
        report.setResolvedAt(LocalDateTime.now());
        report.setResolvedBy(admin);

        // Si RESOLVED → supprimer le contenu signalé
        if (newStatus == Report.ReportStatus.RESOLVED) {
            if (report.getPost() != null) {
                report.getPost().setStatus(Post.PostStatus.HIDDEN);
                postRepository.save(report.getPost());
            }
            if (report.getComment() != null) {
                commentRepository.delete(report.getComment());
            }
        }

        return mapper.toReportResponse(reportRepository.save(report));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getAllReports(int page, int size) {
        Page<Report> pageResult = reportRepository.findAll(PageRequest.of(page, size));
        List<ReportResponse> content = pageResult.getContent().stream()
                .map(mapper::toReportResponse)
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }
}
