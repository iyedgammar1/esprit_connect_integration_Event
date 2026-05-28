package com.esprit.social.dto.response;

import lombok.*;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class UserProfileResponse {
    private Long   userId;
    private String fullName;
    private String email;
    private String role;
    private String createdAt;
    private long   postCount;
    private long   followersCount;
    private long   followingCount;
    private boolean followedByMe;
}
