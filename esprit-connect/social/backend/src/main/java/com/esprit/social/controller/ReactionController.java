package com.esprit.social.controller;

import com.esprit.social.dto.request.ReactionRequest;
import com.esprit.social.dto.response.ReactionResponse;
import com.esprit.social.service.ReactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/posts/{postId}/reactions")
@RequiredArgsConstructor
@Tag(name = "Réactions", description = "Liker / réagir à un post (LIKE, LOVE, HAHA, WOW, SAD, ANGRY)")
public class ReactionController {

    private final ReactionService reactionService;

    /**
     * POST /api/posts/{postId}/reactions
     * Toggle :
     *  - Pas de réaction → créer → 200 + ReactionResponse
     *  - Même type → supprimer → 204
     *  - Type différent → mettre à jour → 200 + ReactionResponse
     */
    @Operation(summary = "Réagir à un post", description = "Toggle : même type → supprime la réaction, type différent → met à jour")
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> toggleReaction(
            @PathVariable Long postId,
            @Valid @RequestBody ReactionRequest req) {

        ReactionResponse response = reactionService.toggleReaction(postId, req);

        if (response == null) {
            // Réaction supprimée (toggle off)
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Ma réaction sur ce post")
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getMyReaction(@PathVariable Long postId) {
        return reactionService.getMyReaction(postId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElse(ResponseEntity.ok(Map.of("reaction", "none")));
    }
}
