package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.MentorshipRelationshipRequest;
import com.esprit.connect.monitoring.dto.MentorshipRelationshipResponse;
import com.esprit.connect.monitoring.service.MentorshipRelationshipService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/relationships")
public class MentorshipRelationshipController {
    private final MentorshipRelationshipService relationshipService;

    public MentorshipRelationshipController(MentorshipRelationshipService relationshipService) {
        this.relationshipService = relationshipService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MentorshipRelationshipResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Relations recuperees avec succes", relationshipService.findAll()));
    }

    @GetMapping("/mentor/{userId}")
    public ResponseEntity<ApiResponse<List<MentorshipRelationshipResponse>>> asMentor(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Relations mentor recuperees avec succes", relationshipService.findAsMentor(userId)));
    }

    @GetMapping("/mentee/{userId}")
    public ResponseEntity<ApiResponse<List<MentorshipRelationshipResponse>>> asMentee(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Relations mentee recuperees avec succes", relationshipService.findAsMentee(userId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MentorshipRelationshipResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Relation recuperee avec succes", relationshipService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MentorshipRelationshipResponse>> create(@Valid @RequestBody MentorshipRelationshipRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Relation creee avec succes", relationshipService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<MentorshipRelationshipResponse>> update(@PathVariable Long id, @Valid @RequestBody MentorshipRelationshipRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Relation mise a jour avec succes", relationshipService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        relationshipService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Relation supprimee avec succes", null));
    }
}
