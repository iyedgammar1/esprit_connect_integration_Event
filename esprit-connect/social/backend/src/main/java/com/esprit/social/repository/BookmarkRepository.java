package com.esprit.social.repository;

import com.esprit.social.entity.Bookmark;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BookmarkRepository extends JpaRepository<Bookmark, Long> {

    Optional<Bookmark> findByUserIdAndPostId(Long userId, Long postId);

    boolean existsByUserIdAndPostId(Long userId, Long postId);

    void deleteByUserIdAndPostId(Long userId, Long postId);

    @Query("SELECT b.post.id FROM Bookmark b WHERE b.user.id = :userId ORDER BY b.createdAt DESC")
    List<Long> findPostIdsByUserId(@Param("userId") Long userId);
}
