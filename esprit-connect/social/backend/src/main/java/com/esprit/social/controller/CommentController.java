package com.esprit.social.controller;

import com.esprit.social.dto.request.CreateCommentRequest;
import com.esprit.social.dto.response.CommentResponse;
import com.esprit.social.dto.response.PageResponse;
import com.esprit.social.service.CommentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
@RequiredArgsConstructor
@Tag(name = "Commentaires", description = "Ajouter, modifier et supprimer des commentaires sur un post")
public class CommentController {

    private final CommentService commentService;

    @Operation(summary = "Commentaires d'un post")
    @GetMapping
    public ResponseEntity<PageResponse<CommentResponse>> getComments(
            @PathVariable Long postId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(commentService.getCommentsForPost(postId, page, size));
    }

    @Operation(summary = "Détail d'un commentaire")
    @GetMapping("/{commentId}")
    public ResponseEntity<CommentResponse> getComment(@PathVariable Long postId,
                                                       @PathVariable Long commentId) {
        return ResponseEntity.ok(commentService.getComment(commentId));
    }

    @Operation(summary = "Ajouter un commentaire")
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<CommentResponse> addComment(
            @PathVariable Long postId,
            @Valid @RequestBody CreateCommentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(commentService.addComment(postId, req));
    }

    @Operation(summary = "Modifier un commentaire", description = "Réservé à l'auteur du commentaire")
    @PutMapping("/{commentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<CommentResponse> updateComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @Valid @RequestBody UpdateCommentBody body) {
        return ResponseEntity.ok(commentService.updateComment(commentId, body.getContent()));
    }

    @Operation(summary = "Supprimer un commentaire", description = "Auteur ou ADMIN")
    @DeleteMapping("/{commentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> deleteComment(@PathVariable Long postId,
                                               @PathVariable Long commentId) {
        commentService.deleteComment(commentId);
        return ResponseEntity.noContent().build();
    }

    @Data
    static class UpdateCommentBody {
        @NotBlank(message = "Le contenu est obligatoire")
        @Size(min = 1, max = 1000)
        private String content;
    }
}
