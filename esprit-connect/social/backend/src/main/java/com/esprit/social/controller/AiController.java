package com.esprit.social.controller;

import com.esprit.social.dto.request.AiAskRequest;
import com.esprit.social.dto.response.AiAnswerResponse;
import com.esprit.social.service.AiService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    @PostMapping("/ask")
    public ResponseEntity<AiAnswerResponse> ask(@RequestBody AiAskRequest req) {
        return ResponseEntity.ok(aiService.ask(req));
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(aiService.getStatus());
    }
}
