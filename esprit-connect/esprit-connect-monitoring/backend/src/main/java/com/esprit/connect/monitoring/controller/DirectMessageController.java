package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.DirectConversationResponse;
import com.esprit.connect.monitoring.dto.DirectMessageRequest;
import com.esprit.connect.monitoring.dto.DirectMessageResponse;
import com.esprit.connect.monitoring.dto.DirectMessageUpdateRequest;
import com.esprit.connect.monitoring.service.DirectMessageService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/direct-messages")
public class DirectMessageController {
    private final DirectMessageService directMessageService;

    public DirectMessageController(DirectMessageService directMessageService) {
        this.directMessageService = directMessageService;
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<DirectConversationResponse>>> conversations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Conversations recuperees avec succes", directMessageService.findConversations(page, size)));
    }

    @GetMapping("/contacts/{contactUserId}")
    public ResponseEntity<ApiResponse<List<DirectMessageResponse>>> messages(
            @PathVariable Long contactUserId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Messages recuperes avec succes", directMessageService.findMessagesWithContact(contactUserId, page, size)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DirectMessageResponse>> send(@Valid @RequestBody DirectMessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Message envoye avec succes", directMessageService.send(request)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<DirectMessageResponse>> update(@PathVariable Long id, @Valid @RequestBody DirectMessageUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Message modifie avec succes", directMessageService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        directMessageService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Message supprime avec succes", null));
    }

    @GetMapping("/{id}/attachment")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long id) {
        return directMessageService.downloadAttachment(id);
    }
}
