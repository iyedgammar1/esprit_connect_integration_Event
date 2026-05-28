package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.AppUserRequest;
import com.esprit.connect.monitoring.dto.AppUserResponse;
import com.esprit.connect.monitoring.dto.UserLocationRequest;
import com.esprit.connect.monitoring.dto.UserLocationResponse;
import com.esprit.connect.monitoring.service.AppUserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/users")
public class AppUserController {
    private final AppUserService appUserService;

    public AppUserController(AppUserService appUserService) {
        this.appUserService = appUserService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<AppUserResponse>>> findAll() {
        return ResponseEntity.ok(ApiResponse.ok("Utilisateurs recuperes avec succes", appUserService.findAll()));
    }

    @GetMapping("/current")
    public ResponseEntity<ApiResponse<AppUserResponse>> current() {
        return ResponseEntity.ok(ApiResponse.ok("Utilisateur courant recupere avec succes", appUserService.findCurrent()));
    }

    @GetMapping("/current/location")
    public ResponseEntity<ApiResponse<UserLocationResponse>> currentLocation() {
        return ResponseEntity.ok(ApiResponse.ok("Localisation courante recuperee avec succes", appUserService.findCurrentLocation()));
    }

    @PutMapping("/current/location")
    public ResponseEntity<ApiResponse<UserLocationResponse>> updateCurrentLocation(@Valid @RequestBody UserLocationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Localisation mise a jour avec succes", appUserService.updateCurrentLocation(request)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AppUserResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Utilisateur recupere avec succes", appUserService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<AppUserResponse>> create(@Valid @RequestBody AppUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Utilisateur cree avec succes", appUserService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<AppUserResponse>> update(@PathVariable Long id, @Valid @RequestBody AppUserRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Utilisateur mis a jour avec succes", appUserService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        appUserService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Utilisateur supprime avec succes", null));
    }
}
