package com.esprit.social.controller;

import com.esprit.social.dto.request.CreatePollRequest;
import com.esprit.social.dto.response.PollResponse;
import com.esprit.social.service.PollService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts/{postId}/poll")
@RequiredArgsConstructor
@Tag(name = "Sondages", description = "Créer et voter dans des sondages liés aux posts")
public class PollController {

    private final PollService pollService;

    @Operation(summary = "Créer un sondage pour un post")
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PollResponse> createPoll(
            @PathVariable Long postId,
            @Valid @RequestBody CreatePollRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pollService.createPoll(postId, req));
    }

    @Operation(summary = "Obtenir le sondage d'un post")
    @GetMapping
    public ResponseEntity<PollResponse> getPoll(@PathVariable Long postId) {
        return ResponseEntity.ok(pollService.getPoll(postId));
    }

    @Operation(summary = "Voter pour une option")
    @PostMapping("/vote/{optionId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PollResponse> vote(
            @PathVariable Long postId,
            @PathVariable Long optionId) {
        return ResponseEntity.ok(pollService.vote(postId, optionId));
    }
}
