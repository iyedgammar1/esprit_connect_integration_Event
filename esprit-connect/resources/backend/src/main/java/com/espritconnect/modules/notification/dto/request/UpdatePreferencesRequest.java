package com.espritconnect.modules.notification.dto.request;

import com.espritconnect.modules.notification.entity.enums.NotificationChannel;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePreferencesRequest {

    @NotEmpty(message = "Au moins une preference doit etre fournie")
    @Valid
    private List<PreferenceItem> preferences;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PreferenceItem {

        @NotNull(message = "Le canal est obligatoire")
        private NotificationChannel channel;

        @NotNull(message = "Le type de notification est obligatoire")
        private NotificationType notificationType;

        private boolean enabled;
    }
}
