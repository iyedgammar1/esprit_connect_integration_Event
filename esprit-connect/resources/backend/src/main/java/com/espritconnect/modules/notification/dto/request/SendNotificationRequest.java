package com.espritconnect.modules.notification.dto.request;

import com.espritconnect.modules.notification.entity.enums.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SendNotificationRequest {

    @NotNull(message = "Le destinataire est obligatoire")
    private Long recipientId;

    @NotNull(message = "Le type de notification est obligatoire")
    private NotificationType type;

    @NotBlank(message = "Le titre est obligatoire")
    @Size(max = 255, message = "Le titre ne peut depasser 255 caracteres")
    private String title;

    @NotBlank(message = "Le corps est obligatoire")
    @Size(max = 1000, message = "Le corps ne peut depasser 1000 caracteres")
    private String body;

    @Size(max = 500, message = "Le lien ne peut depasser 500 caracteres")
    private String link;
}
