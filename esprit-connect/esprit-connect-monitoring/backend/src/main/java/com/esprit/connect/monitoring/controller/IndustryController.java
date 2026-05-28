package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.IndustryRequest;
import com.esprit.connect.monitoring.dto.IndustryResponse;
import com.esprit.connect.monitoring.service.IndustryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/industries")
public class IndustryController {
    private final IndustryService industryService;

    public IndustryController(IndustryService industryService) {
        this.industryService = industryService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<IndustryResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Industries recuperees avec succes", industryService.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<IndustryResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Industrie recuperee avec succes", industryService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<IndustryResponse>> create(@Valid @RequestBody IndustryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Industrie creee avec succes", industryService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<IndustryResponse>> update(@PathVariable Long id, @Valid @RequestBody IndustryRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Industrie mise a jour avec succes", industryService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        industryService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Industrie supprimee avec succes", null));
    }
}
