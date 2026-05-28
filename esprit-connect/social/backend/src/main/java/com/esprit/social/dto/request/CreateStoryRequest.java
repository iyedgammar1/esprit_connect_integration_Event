package com.esprit.social.dto.request;

public record CreateStoryRequest(
        String content,
        String mediaUrl,
        String backgroundColor
) {}
