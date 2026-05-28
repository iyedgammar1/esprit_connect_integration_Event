package com.esprit.social.repository;

import com.esprit.social.entity.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    /** Signalements en attente de traitement (pour le backoffice admin) */
    Page<Report> findByStatusOrderByCreatedAtDesc(Report.ReportStatus status, Pageable pageable);

    /** Vérifier si un user a déjà signalé un post précis */
    boolean existsByReporterIdAndPostId(Long reporterId, Long postId);

    /** Vérifier si un user a déjà signalé un commentaire précis */
    boolean existsByReporterIdAndCommentId(Long reporterId, Long commentId);

    /** Signalements sur un post précis */
    Page<Report> findByPostIdOrderByCreatedAtDesc(Long postId, Pageable pageable);

    /** Comptage par statut */
    long countByStatus(Report.ReportStatus status);
}
