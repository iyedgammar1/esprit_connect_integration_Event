package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DirectMessageRequest(
        @NotNull(message = "Le destinataire est obligatoire") Long recipientId,
        @Size(max = 4000) String body,
        @Size(max = 260) String attachmentName,
        @Size(max = 120) String attachmentContentType,
        String attachmentDataBase64
) {}
