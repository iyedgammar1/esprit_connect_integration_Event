package com.esprit.connect.monitoring.dto;

import com.fasterxml.jackson.databind.JsonNode;

public record VideoCallSignalingMessage(
        String type,
        Long callId,
        Long fromUserId,
        Long toUserId,
        JsonNode payload
) {
}
