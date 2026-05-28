package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.AiMentorMatchesResponse;
import com.esprit.connect.monitoring.service.AiMentorMatchingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/monitoring/mentoring/ai-matches")
public class AiMentorMatchingController {
    private final AiMentorMatchingService aiMentorMatchingService;

    public AiMentorMatchingController(AiMentorMatchingService aiMentorMatchingService) {
        this.aiMentorMatchingService = aiMentorMatchingService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<AiMentorMatchesResponse>> getAiMatches(@RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(
                "AI mentor matches calculated successfully",
                aiMentorMatchingService.getAiMentorMatchesForCurrentUser(limit)
        ));
    }
}
