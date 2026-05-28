package com.espritconnect.modules.notification.dto.response;

import com.espritconnect.modules.notification.entity.enums.NotificationChannel;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreferenceResponse {

    private Long userId;
    private List<PreferenceItem> preferences;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PreferenceItem {
        private NotificationChannel channel;
        private NotificationType notificationType;
        private boolean enabled;
    }
}
