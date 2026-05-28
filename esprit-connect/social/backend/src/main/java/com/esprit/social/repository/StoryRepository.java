package com.esprit.social.repository;

import com.esprit.social.entity.Story;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface StoryRepository extends JpaRepository<Story, Long> {
    List<Story> findByCreatedAtAfterOrderByCreatedAtAsc(LocalDateTime since);
    List<Story> findByAuthorIdAndCreatedAtAfter(Long authorId, LocalDateTime since);
    void deleteByCreatedAtBefore(LocalDateTime cutoff);
}
