package com.esprit.connect.monitoring.dto;

import java.time.LocalDateTime;

public record DirectMessageResponse(
        Long id,
        Long conversationId,
        UserSummary sender,
        UserSummary recipient,
        String body,
        String attachmentName,
        String attachmentContentType,
        String attachmentDataBase64,
        String attachmentDownloadUrl,
        Long attachmentSizeBytes,
        LocalDateTime readAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
