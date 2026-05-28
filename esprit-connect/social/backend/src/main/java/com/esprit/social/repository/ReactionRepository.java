package com.esprit.social.repository;

import com.esprit.social.entity.Reaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReactionRepository extends JpaRepository<Reaction, Long> {

    Optional<Reaction> findByUserIdAndPostId(Long userId, Long postId);

    boolean existsByUserIdAndPostId(Long userId, Long postId);

    /** Comptage par type pour un post donné */
    @Query("SELECT r.type, COUNT(r) FROM Reaction r WHERE r.post.id = :postId GROUP BY r.type")
    List<Object[]> countByTypeForPost(@Param("postId") Long postId);

    /** Nombre total de réactions sur un post */
    long countByPostId(Long postId);

    void deleteByUserIdAndPostId(Long userId, Long postId);

    /** Total global de toutes les réactions */
    long count();

    /** Répartition globale par type de réaction */
    @Query("SELECT r.type, COUNT(r) FROM Reaction r GROUP BY r.type")
    List<Object[]> countByTypeGlobal();
}
