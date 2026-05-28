package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.CompanyRequest;
import com.esprit.connect.monitoring.dto.CompanyResponse;
import com.esprit.connect.monitoring.service.CompanyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/companies")
public class CompanyController {
    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CompanyResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Entreprises recuperees avec succes", companyService.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CompanyResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Entreprise recuperee avec succes", companyService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CompanyResponse>> create(@Valid @RequestBody CompanyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Entreprise creee avec succes", companyService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CompanyResponse>> update(@PathVariable Long id, @Valid @RequestBody CompanyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Entreprise mise a jour avec succes", companyService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        companyService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Entreprise supprimee avec succes", null));
    }
}
