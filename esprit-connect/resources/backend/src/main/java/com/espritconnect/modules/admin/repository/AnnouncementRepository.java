package com.espritconnect.modules.admin.repository;

import com.espritconnect.modules.admin.entity.Announcement;
import com.espritconnect.modules.admin.entity.enums.AnnouncementAudience;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    List<Announcement> findByAudienceInAndExpiresAtAfterOrderByPublishedAtDesc(
            List<AnnouncementAudience> audiences, LocalDateTime now);

    Page<Announcement> findAllByOrderByPublishedAtDesc(Pageable pageable);
}
