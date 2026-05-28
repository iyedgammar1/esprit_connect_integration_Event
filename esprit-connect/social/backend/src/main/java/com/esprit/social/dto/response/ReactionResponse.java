package com.esprit.social.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data @Builder
public class ReactionResponse {
    private Long id;
    private Long userId;
    private String userName;
    private Long postId;
    private String type;
    private LocalDateTime createdAt;
}
