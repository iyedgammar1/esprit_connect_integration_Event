package com.esprit.social.controller;

import com.esprit.social.service.CommentReactionService;
import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/comments")
@RequiredArgsConstructor
public class CommentReactionController {

    private final CommentReactionService commentReactionService;

    @Operation(summary = "Toggle like sur un commentaire")
    @PostMapping("/{commentId}/like")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> toggleLike(@PathVariable Long commentId) {
        boolean liked = commentReactionService.toggleLike(commentId);
        return ResponseEntity.ok(Map.of(
                "liked", liked,
                "likeCount", commentReactionService.getLikeCount(commentId)
        ));
    }
}
