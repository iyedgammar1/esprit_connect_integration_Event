package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.MentorProfileRequest;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;
import com.esprit.connect.monitoring.service.MentorProfileService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/mentor-profiles")
public class MentorProfileController {
    private final MentorProfileService mentorProfileService;

    public MentorProfileController(MentorProfileService mentorProfileService) {
        this.mentorProfileService = mentorProfileService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MentorProfileResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Profils mentors recuperes avec succes", mentorProfileService.findAll()));
    }

    @GetMapping("/suggested")
    public ResponseEntity<ApiResponse<List<MentorProfileResponse>>> suggested() {
        return ResponseEntity.ok(ApiResponse.ok("Mentors suggeres recuperes avec succes", mentorProfileService.findSuggested()));
    }

    @GetMapping("/my-location")
    public ResponseEntity<ApiResponse<List<MentorProfileResponse>>> myLocation() {
        return ResponseEntity.ok(ApiResponse.ok("Mentors de votre localisation recuperes avec succes", mentorProfileService.findInCurrentUserLocation()));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<MentorProfileResponse>> mine() {
        return ResponseEntity.ok(ApiResponse.ok("Votre profil mentor recupere avec succes", mentorProfileService.findMine()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MentorProfileResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Profil mentor recupere avec succes", mentorProfileService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MentorProfileResponse>> create(@Valid @RequestBody MentorProfileRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Profil mentor cree avec succes", mentorProfileService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<MentorProfileResponse>> update(@PathVariable Long id, @Valid @RequestBody MentorProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Profil mentor mis a jour avec succes", mentorProfileService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        mentorProfileService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Profil mentor supprime avec succes", null));
    }
}
