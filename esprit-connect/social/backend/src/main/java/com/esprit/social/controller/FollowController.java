package com.esprit.social.controller;

import com.esprit.social.service.FollowService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Follow", description = "Suivre / ne plus suivre un utilisateur")
public class FollowController {

    private final FollowService followService;

    @Operation(summary = "Toggle follow/unfollow")
    @PostMapping("/{id}/follow")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> toggleFollow(@PathVariable Long id) {
        boolean following = followService.toggleFollow(id);
        return ResponseEntity.ok(Map.of(
                "following", following,
                "followersCount", followService.getFollowerCount(id)
        ));
    }

    @Operation(summary = "Statut de follow envers un utilisateur")
    @GetMapping("/{id}/follow")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> followStatus(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of(
                "following", followService.isFollowing(id),
                "followersCount", followService.getFollowerCount(id),
                "followingCount", followService.getFollowingCount(id)
        ));
    }
}
