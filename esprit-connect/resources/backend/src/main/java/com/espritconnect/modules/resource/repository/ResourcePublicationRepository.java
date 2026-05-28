package com.espritconnect.modules.resource.repository;

import com.espritconnect.modules.resource.entity.ResourcePublication;
import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ResourcePublicationRepository extends JpaRepository<ResourcePublication, Long> {

    Page<ResourcePublication> findByStatusOrderByCreatedAtDesc(ResourceStatus status, Pageable pageable);

    Page<ResourcePublication> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<ResourcePublication> findByAuthorIdOrderByCreatedAtDesc(Long authorId, Pageable pageable);

    // ── Hierarchy queries ────────────────────────────────────────────────

    /** Approved root folders (parent_id IS NULL). */
    Page<ResourcePublication> findByParentIdIsNullAndStatusOrderByCreatedAtDesc(
            ResourceStatus status, Pageable pageable);

    /** All root folders (any status) — used for admin's folder browse view. */
    Page<ResourcePublication> findByParentIdIsNullOrderByCreatedAtDesc(Pageable pageable);

    /** Approved children of a given folder. */
    Page<ResourcePublication> findByParentIdAndStatusOrderByCreatedAtDesc(
            Long parentId, ResourceStatus status, Pageable pageable);

    /** Admin queue : ALL children of a given folder, any status. */
    Page<ResourcePublication> findByParentIdOrderByCreatedAtDesc(Long parentId, Pageable pageable);

    /** Count approved children — used for folder.itemCount. */
    long countByParentIdAndStatus(Long parentId, ResourceStatus status);

    long countByStatus(ResourceStatus status);
}
