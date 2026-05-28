package com.esprit.social.service;

import com.esprit.social.entity.Comment;
import com.esprit.social.entity.CommentReaction;
import com.esprit.social.entity.User;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.repository.CommentReactionRepository;
import com.esprit.social.repository.CommentRepository;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class CommentReactionService {

    private final CommentReactionRepository commentReactionRepository;
    private final CommentRepository commentRepository;

    /** Toggle like sur un commentaire – retourne true si liké, false si déliké */
    public boolean toggleLike(Long commentId) {
        User currentUser = SecurityUtils.getCurrentUser();
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire", commentId));

        Optional<CommentReaction> existing = commentReactionRepository
                .findByUserIdAndCommentId(currentUser.getId(), commentId);
        if (existing.isPresent()) {
            commentReactionRepository.delete(existing.get());
            return false;
        }
        commentReactionRepository.save(CommentReaction.builder()
                .user(currentUser)
                .comment(comment)
                .build());
        return true;
    }

    @Transactional(readOnly = true)
    public long getLikeCount(Long commentId) {
        return commentReactionRepository.countByCommentId(commentId);
    }

    @Transactional(readOnly = true)
    public boolean isLikedByMe(Long commentId) {
        try {
            Long userId = SecurityUtils.getCurrentUserId();
            return commentReactionRepository.existsByUserIdAndCommentId(userId, commentId);
        } catch (Exception e) {
            return false;
        }
    }
}
