package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.DirectConversationResponse;
import com.esprit.connect.monitoring.dto.DirectMessageRequest;
import com.esprit.connect.monitoring.dto.DirectMessageResponse;
import com.esprit.connect.monitoring.dto.DirectMessageUpdateRequest;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;

import java.util.List;

public interface DirectMessageService {
    List<DirectConversationResponse> findConversations();
    List<DirectConversationResponse> findConversations(int page, int size);
    List<DirectMessageResponse> findMessagesWithContact(Long contactUserId);
    List<DirectMessageResponse> findMessagesWithContact(Long contactUserId, int page, int size);
    DirectMessageResponse send(DirectMessageRequest request);
    DirectMessageResponse update(Long id, DirectMessageUpdateRequest request);
    void delete(Long id);
    ResponseEntity<Resource> downloadAttachment(Long id);
}
