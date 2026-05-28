package com.espritconnect.modules.admin.dto.response;

import com.espritconnect.modules.admin.entity.enums.AnnouncementAudience;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnnouncementResponse {
    private Long id;
    private String title;
    private String body;
    private AnnouncementAudience audience;
    private String authorName;
    private LocalDateTime publishedAt;
    private LocalDateTime expiresAt;
}
