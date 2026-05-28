package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record VideoCallRequest(
        @NotNull(message = "Le destinataire est obligatoire") Long recipientId,
        Long mentorProfileId,
        @Size(max = 120) String meetingId,
        @Size(max = 120) String displayName
) {}
