package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.VideoCallStatus;

import java.time.LocalDateTime;

public record VideoCallResponse(
        Long id,
        UserSummary initiator,
        UserSummary recipient,
        Long mentorProfileId,
        String meetingId,
        String displayName,
        VideoCallStatus status,
        LocalDateTime startedAt,
        LocalDateTime endedAt,
        Integer durationSeconds,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
