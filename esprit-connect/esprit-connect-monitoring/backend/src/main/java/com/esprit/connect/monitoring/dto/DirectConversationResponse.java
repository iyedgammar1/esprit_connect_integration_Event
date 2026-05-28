package com.esprit.connect.monitoring.dto;

import java.time.LocalDateTime;

public record DirectConversationResponse(
        Long id,
        UserSummary contact,
        DirectMessageResponse lastMessage,
        Long unreadCount,
        LocalDateTime lastMessageAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
