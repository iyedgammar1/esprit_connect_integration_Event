package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.UserInteractionRequest;
import com.esprit.connect.monitoring.dto.UserInteractionResponse;
import com.esprit.connect.monitoring.service.UserInteractionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/interactions")
public class UserInteractionController {
    private final UserInteractionService userInteractionService;

    public UserInteractionController(UserInteractionService userInteractionService) {
        this.userInteractionService = userInteractionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserInteractionResponse>>> mine() {
        return ResponseEntity.ok(ApiResponse.ok("Interactions recuperees avec succes", userInteractionService.findMine()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserInteractionResponse>> record(@Valid @RequestBody UserInteractionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Interaction enregistree avec succes", userInteractionService.record(request)));
    }
}
