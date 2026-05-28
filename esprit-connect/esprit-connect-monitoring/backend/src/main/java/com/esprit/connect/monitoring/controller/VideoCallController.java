package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.VideoCallEndRequest;
import com.esprit.connect.monitoring.dto.VideoCallRequest;
import com.esprit.connect.monitoring.dto.VideoCallResponse;
import com.esprit.connect.monitoring.service.VideoCallService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/video-calls")
public class VideoCallController {
    private final VideoCallService videoCallService;

    public VideoCallController(VideoCallService videoCallService) {
        this.videoCallService = videoCallService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<VideoCallResponse>>> myHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Historique des appels recupere avec succes", videoCallService.findMyHistory(page, size)));
    }

    @GetMapping("/contacts/{contactUserId}")
    public ResponseEntity<ApiResponse<List<VideoCallResponse>>> contactHistory(
            @PathVariable Long contactUserId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Historique des appels du contact recupere avec succes", videoCallService.findHistoryWithContact(contactUserId, page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<VideoCallResponse>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Appel video recupere avec succes", videoCallService.findById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<VideoCallResponse>> start(@Valid @RequestBody VideoCallRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Appel video demarre avec succes", videoCallService.start(request)));
    }

    @PatchMapping("/{id}/join")
    public ResponseEntity<ApiResponse<VideoCallResponse>> join(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Appel video accepte avec succes", videoCallService.join(id)));
    }

    @PatchMapping("/{id}/end")
    public ResponseEntity<ApiResponse<VideoCallResponse>> end(@PathVariable Long id, @Valid @RequestBody VideoCallEndRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Appel video termine avec succes", videoCallService.end(id, request)));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<VideoCallResponse>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Appel video annule avec succes", videoCallService.cancel(id)));
    }
}
