package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.JobFunctionRequest;
import com.esprit.connect.monitoring.dto.JobFunctionResponse;
import com.esprit.connect.monitoring.service.JobFunctionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/job-functions")
public class JobFunctionController {
    private final JobFunctionService jobFunctionService;

    public JobFunctionController(JobFunctionService jobFunctionService) {
        this.jobFunctionService = jobFunctionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<JobFunctionResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Fonctions recuperees avec succes", jobFunctionService.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<JobFunctionResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Fonction recuperee avec succes", jobFunctionService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<JobFunctionResponse>> create(@Valid @RequestBody JobFunctionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Fonction creee avec succes", jobFunctionService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<JobFunctionResponse>> update(@PathVariable Long id, @Valid @RequestBody JobFunctionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Fonction mise a jour avec succes", jobFunctionService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        jobFunctionService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Fonction supprimee avec succes", null));
    }
}
