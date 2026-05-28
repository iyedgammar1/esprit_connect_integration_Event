package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.MentorshipRequestRequest;
import com.esprit.connect.monitoring.dto.MentorshipRequestResponse;
import com.esprit.connect.monitoring.service.MentorshipRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/requests")
public class MentorshipRequestController {
    private final MentorshipRequestService requestService;

    public MentorshipRequestController(MentorshipRequestService requestService) {
        this.requestService = requestService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MentorshipRequestResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Demandes recuperees avec succes", requestService.findAll()));
    }

    @GetMapping("/sent/{userId}")
    public ResponseEntity<ApiResponse<List<MentorshipRequestResponse>>> sent(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Demandes envoyees recuperees avec succes", requestService.findSentByUser(userId)));
    }

    @GetMapping("/received/{userId}")
    public ResponseEntity<ApiResponse<List<MentorshipRequestResponse>>> received(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Demandes recues recuperees avec succes", requestService.findReceivedByUser(userId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MentorshipRequestResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Demande recuperee avec succes", requestService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MentorshipRequestResponse>> create(@Valid @RequestBody MentorshipRequestRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Demande envoyee avec succes", requestService.create(request)));
    }

    @PostMapping("/follow/{mentorProfileId}")
    public ResponseEntity<ApiResponse<MentorshipRequestResponse>> follow(@PathVariable Long mentorProfileId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Mentor suivi avec succes", requestService.follow(mentorProfileId)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<MentorshipRequestResponse>> update(@PathVariable Long id, @Valid @RequestBody MentorshipRequestRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Demande mise a jour avec succes", requestService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        requestService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Demande supprimee avec succes", null));
    }
}
