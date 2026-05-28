package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.ScheduleInvitationRequest;
import com.esprit.connect.monitoring.dto.ScheduleInvitationResponse;
import com.esprit.connect.monitoring.service.ScheduleInvitationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/schedule-invitations")
public class ScheduleInvitationController {
    private final ScheduleInvitationService scheduleInvitationService;

    public ScheduleInvitationController(ScheduleInvitationService scheduleInvitationService) {
        this.scheduleInvitationService = scheduleInvitationService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ScheduleInvitationResponse>> create(@Valid @RequestBody ScheduleInvitationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.created("Invitation envoyee avec succes", scheduleInvitationService.create(request))
        );
    }

    @GetMapping("/sent")
    public ResponseEntity<ApiResponse<List<ScheduleInvitationResponse>>> mySent() {
        return ResponseEntity.ok(ApiResponse.ok("Invitations envoyees recuperees avec succes", scheduleInvitationService.findMySent()));
    }

    @GetMapping("/received")
    public ResponseEntity<ApiResponse<List<ScheduleInvitationResponse>>> myReceived() {
        return ResponseEntity.ok(ApiResponse.ok("Invitations recues recuperees avec succes", scheduleInvitationService.findMyReceived()));
    }

    @GetMapping("/sent/{userId}")
    public ResponseEntity<ApiResponse<List<ScheduleInvitationResponse>>> sentByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Invitations envoyees recuperees avec succes", scheduleInvitationService.findSentByUser(userId)));
    }

    @GetMapping("/received/{userId}")
    public ResponseEntity<ApiResponse<List<ScheduleInvitationResponse>>> receivedByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.ok("Invitations recues recuperees avec succes", scheduleInvitationService.findReceivedByUser(userId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ScheduleInvitationResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Invitation recuperee avec succes", scheduleInvitationService.findById(id)));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<ScheduleInvitationResponse>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Invitation annulee avec succes", scheduleInvitationService.cancel(id)));
    }

    @PatchMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<ScheduleInvitationResponse>> accept(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Invitation acceptee avec succes", scheduleInvitationService.accept(id)));
    }

    @PatchMapping("/{id}/decline")
    public ResponseEntity<ApiResponse<ScheduleInvitationResponse>> decline(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Invitation refusee avec succes", scheduleInvitationService.decline(id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        scheduleInvitationService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Invitation supprimee avec succes", null));
    }
}
