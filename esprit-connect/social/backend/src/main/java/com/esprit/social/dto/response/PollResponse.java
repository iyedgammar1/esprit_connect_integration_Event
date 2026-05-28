package com.esprit.social.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data @Builder
public class PollResponse {
    private Long id;
    private Long postId;
    private String question;
    private LocalDateTime expiresAt;
    private LocalDateTime createdAt;
    private int totalVotes;
    private Long myVoteOptionId;
    private List<PollOptionResponse> options;

    @Data @Builder
    public static class PollOptionResponse {
        private Long id;
        private String text;
        private int votes;
        private double percent;
    }
}
