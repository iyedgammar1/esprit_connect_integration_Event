package com.espritconnect.modules.notification.dto.response;

import com.espritconnect.modules.notification.entity.enums.NotificationType;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private Long id;
    private NotificationType type;
    private String title;
    private String body;
    private String link;

    @JsonProperty("isRead")
    private boolean isRead;

    private LocalDateTime createdAt;
}
