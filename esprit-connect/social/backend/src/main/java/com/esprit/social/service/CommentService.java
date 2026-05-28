package com.esprit.social.service;

import com.esprit.social.dto.request.CreateCommentRequest;
import com.esprit.social.service.NotificationService;
import com.esprit.social.dto.response.CommentResponse;
import com.esprit.social.dto.response.PageResponse;
import com.esprit.social.entity.Comment;
import com.esprit.social.entity.Post;
import com.esprit.social.entity.User;
import com.esprit.social.exception.ForbiddenException;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.mapper.SocialMapper;
import com.esprit.social.repository.CommentRepository;
import com.esprit.social.repository.PostRepository;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;
    private final SocialMapper mapper;
    private final NotificationService notificationService;

    // =========================================================
    //  CREATE – associé à l'utilisateur connecté
    // =========================================================

    public CommentResponse addComment(Long postId, CreateCommentRequest req) {
        User currentUser = SecurityUtils.getCurrentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        Comment.CommentBuilder builder = Comment.builder()
                .post(post)
                .author(currentUser)
                .content(req.getContent());

        // Lier au commentaire parent si c'est une réponse
        if (req.getParentCommentId() != null) {
            Comment parent = commentRepository.findById(req.getParentCommentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Commentaire parent", req.getParentCommentId()));
            // Vérifier que le parent appartient bien au même post
            if (!parent.getPost().getId().equals(postId)) {
                throw new ResourceNotFoundException("Commentaire parent non trouvé sur ce post");
            }
            builder.parentComment(parent);
        }

        Comment saved = commentRepository.save(builder.build());
        notificationService.notifyComment(currentUser, post);
        notificationService.notifyMentions(currentUser, post, req.getContent());
        return mapper.toCommentResponse(saved);
    }

    // =========================================================
    //  READ
    // =========================================================

    @Transactional(readOnly = true)
    public PageResponse<CommentResponse> getCommentsForPost(Long postId, int page, int size) {
        postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        Page<Comment> pageResult = commentRepository
                .findByPostIdAndParentCommentIsNullOrderByCreatedAtAsc(postId, PageRequest.of(page, size));

        List<CommentResponse> content = pageResult.getContent().stream()
                .map(mapper::toCommentResponse)
                .collect(Collectors.toList());

        return mapper.toPageResponse(pageResult, content);
    }

    @Transactional(readOnly = true)
    public CommentResponse getComment(Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire", commentId));
        return mapper.toCommentResponse(comment);
    }

    // =========================================================
    //  UPDATE – Seul l'auteur peut modifier son commentaire
    // =========================================================

    public CommentResponse updateComment(Long commentId, String newContent) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire", commentId));

        User currentUser = SecurityUtils.getCurrentUser();
        if (!comment.getAuthor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Vous ne pouvez modifier que vos propres commentaires");
        }

        comment.setContent(newContent);
        return mapper.toCommentResponse(commentRepository.save(comment));
    }

    // =========================================================
    //  DELETE – Auteur ou ADMIN
    //  Cascade ALL + orphanRemoval : suppression → replies supprimées
    // =========================================================

    public void deleteComment(Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire", commentId));

        User currentUser = SecurityUtils.getCurrentUser();
        if (!comment.getAuthor().getId().equals(currentUser.getId())
                && currentUser.getRole() != User.Role.ADMIN) {
            throw new ForbiddenException("Vous n'êtes pas autorisé à supprimer ce commentaire");
        }

        commentRepository.delete(comment);
    }
}
