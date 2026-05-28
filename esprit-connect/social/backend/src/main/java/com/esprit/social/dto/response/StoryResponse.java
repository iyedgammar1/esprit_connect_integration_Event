package com.esprit.social.dto.response;

import java.time.LocalDateTime;

public record StoryResponse(
        Long id,
        Long authorId,
        String authorName,
        String content,
        String mediaUrl,
        String backgroundColor,
        LocalDateTime createdAt
) {}
