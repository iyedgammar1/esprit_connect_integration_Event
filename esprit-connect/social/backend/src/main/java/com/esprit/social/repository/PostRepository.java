package com.esprit.social.repository;

import com.esprit.social.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PostRepository extends JpaRepository<Post, Long> {

    /** Fil principal : tous les posts ACTIVE, triés du plus récent */
    Page<Post> findByStatusOrderByCreatedAtDesc(Post.PostStatus status, Pageable pageable);

    /** Fil filtré par type */
    Page<Post> findByStatusAndTypeOrderByCreatedAtDesc(Post.PostStatus status, Post.PostType type, Pageable pageable);

    /** Posts d'un auteur précis */
    Page<Post> findByAuthorIdAndStatusOrderByCreatedAtDesc(Long authorId, Post.PostStatus status, Pageable pageable);

    /** Recherche full-text simple dans le contenu */
    @Query("SELECT p FROM Post p WHERE p.status = 'ACTIVE' AND LOWER(p.content) LIKE LOWER(CONCAT('%',:keyword,'%')) ORDER BY p.createdAt DESC")
    Page<Post> searchByKeyword(@Param("keyword") String keyword, Pageable pageable);

    /** Posts contenant un tag précis */
    @Query("SELECT p FROM Post p JOIN p.tags t WHERE t.name = :tagName AND p.status = 'ACTIVE' ORDER BY p.createdAt DESC")
    Page<Post> findByTagName(@Param("tagName") String tagName, Pageable pageable);

    /** Comptage des posts d'un user dans une fenêtre de temps (rate limiting) */
    long countByAuthorIdAndCreatedAtAfter(Long authorId, LocalDateTime since);

    /** Tous les posts (admin) */
    Page<Post> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /** Total posts actifs */
    long countByStatus(Post.PostStatus status);

    /** Nombre de posts actifs d'un auteur */
    long countByAuthorIdAndStatus(Long authorId, Post.PostStatus status);

    /** Nombre total de posts d'un auteur (tout statut) */
    long countByAuthorId(Long authorId);

    /** Top auteurs par nombre de posts */
    @Query("SELECT p.author.id, p.author.fullName, COUNT(p) as postCount FROM Post p WHERE p.status = 'ACTIVE' GROUP BY p.author.id, p.author.fullName ORDER BY postCount DESC")
    List<Object[]> findTopAuthors(Pageable pageable);

    /** Répartition par type de post (ACTIVE only) */
    @Query("SELECT p.type, COUNT(p) FROM Post p WHERE p.status = 'ACTIVE' GROUP BY p.type")
    List<Object[]> countByType();

    /** Nombre de posts créés par jour depuis une date (ACTIVE only) */
    @Query(value = "SELECT DATE(p.created_at) as d, COUNT(*) FROM posts p " +
            "WHERE p.status = 'ACTIVE' AND p.created_at >= :since " +
            "GROUP BY DATE(p.created_at) ORDER BY d ASC", nativeQuery = true)
    List<Object[]> countPerDaySince(@Param("since") LocalDateTime since);
}
