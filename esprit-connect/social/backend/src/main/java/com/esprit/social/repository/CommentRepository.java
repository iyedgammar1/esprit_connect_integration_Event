package com.esprit.social.repository;

import com.esprit.social.entity.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {

    /** Commentaires de niveau 1 (sans parent) pour un post donné */
    Page<Comment> findByPostIdAndParentCommentIsNullOrderByCreatedAtAsc(Long postId, Pageable pageable);

    /** Réponses à un commentaire parent */
    List<Comment> findByParentCommentIdOrderByCreatedAtAsc(Long parentId);

    /** Nombre de commentaires sur un post */
    long countByPostId(Long postId);

    /** Nombre de commentaires d'un auteur */
    long countByAuthorId(Long authorId);
}
