package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.AiCoachRequest;
import com.esprit.connect.monitoring.dto.AiCoachResponse;
import com.esprit.connect.monitoring.dto.MessageModerationRequest;
import com.esprit.connect.monitoring.dto.MessageModerationResponse;
import com.esprit.connect.monitoring.service.StudentAiAssistantService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/monitoring/ai")
public class StudentAiAssistantController {
    private final StudentAiAssistantService studentAiAssistantService;

    public StudentAiAssistantController(StudentAiAssistantService studentAiAssistantService) {
        this.studentAiAssistantService = studentAiAssistantService;
    }

    @PostMapping("/coach")
    public ResponseEntity<ApiResponse<AiCoachResponse>> coach(@Valid @RequestBody AiCoachRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Coach IA genere avec succes", studentAiAssistantService.coach(request)));
    }

    @PostMapping("/moderation/check")
    public ResponseEntity<ApiResponse<MessageModerationResponse>> moderate(@Valid @RequestBody MessageModerationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Analyse de moderation terminee", studentAiAssistantService.moderate(request)));
    }
}
