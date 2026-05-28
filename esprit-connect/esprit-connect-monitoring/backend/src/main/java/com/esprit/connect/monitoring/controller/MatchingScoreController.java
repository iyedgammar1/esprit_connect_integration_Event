package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.MatchingScoreRequest;
import com.esprit.connect.monitoring.dto.MatchingScoreResponse;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;
import com.esprit.connect.monitoring.service.MatchingScoreService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/matching")
public class MatchingScoreController {
    private final MatchingScoreService matchingScoreService;

    public MatchingScoreController(MatchingScoreService matchingScoreService) {
        this.matchingScoreService = matchingScoreService;
    }

    @GetMapping("/scores")
    public ResponseEntity<ApiResponse<List<MatchingScoreResponse>>> scores() {
        return ResponseEntity.ok(ApiResponse.ok("Scores de matching recuperes avec succes", matchingScoreService.findMine()));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<ApiResponse<List<MentorProfileResponse>>> recommendations() {
        return ResponseEntity.ok(ApiResponse.ok("Recommendations de matching recuperees avec succes", matchingScoreService.findRecommendations()));
    }

    @PostMapping("/scores")
    public ResponseEntity<ApiResponse<MatchingScoreResponse>> upsert(@Valid @RequestBody MatchingScoreRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Score de matching enregistre avec succes", matchingScoreService.upsert(request)));
    }

    @PostMapping("/recalculate")
    public ResponseEntity<ApiResponse<Void>> recalculate() {
        matchingScoreService.recalculateForCurrentUser();
        return ResponseEntity.ok(ApiResponse.ok("Scores recalcules avec succes", null));
    }
}
