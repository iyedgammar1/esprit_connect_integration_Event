package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.MenteeLimitRequest;
import com.esprit.connect.monitoring.dto.MentoringSettingsRequest;
import com.esprit.connect.monitoring.dto.MentoringSettingsResponse;
import com.esprit.connect.monitoring.service.MentoringSettingsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/settings")
public class MentoringSettingsController {
    private final MentoringSettingsService settingsService;

    public MentoringSettingsController(MentoringSettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<MentoringSettingsResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Parametres recuperes avec succes", settingsService.findAll()));
    }

    @GetMapping("/current")
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> findCurrent() {
        return ResponseEntity.ok(ApiResponse.ok("Parametres utilisateur courant recuperes avec succes", settingsService.findCurrentOrDefault()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Parametres recuperes avec succes", settingsService.findById(id)));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> findByUserId(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Parametres utilisateur recuperes avec succes", settingsService.findByUserId(userId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> create(@Valid @RequestBody MentoringSettingsRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Parametres crees avec succes", settingsService.create(request)));
    }

    @PutMapping("/current")
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> upsertCurrent(@Valid @RequestBody MentoringSettingsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Parametres mis a jour avec succes", settingsService.upsertForCurrentUser(request)));
    }

    @PatchMapping("/current/mentee-limit")
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> updateMenteeLimit(@Valid @RequestBody MenteeLimitRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Mentee limit updated successfully.", settingsService.updateMenteeLimit(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<MentoringSettingsResponse>> update(@PathVariable Long id, @Valid @RequestBody MentoringSettingsRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Parametres mis a jour avec succes", settingsService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        settingsService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Parametres supprimes avec succes", null));
    }
}
