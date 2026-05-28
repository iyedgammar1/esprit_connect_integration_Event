package com.esprit.connect.monitoring.dto;

import jakarta.validation.constraints.Size;

public record AiCoachRequest(
        @Size(max = 40) String context,
        Long recipientId,
        Long mentorProfileId,
        @Size(max = 4000) String draftMessage,
        @Size(max = 240) String topic
) {}
