package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.MeetingType;
import com.esprit.connect.monitoring.enums.ScheduleInvitationStatus;

import java.time.LocalDateTime;

public record ScheduleInvitationResponse(
        Long id,
        UserSummary sender,
        UserSummary recipient,
        Long mentorProfileId,
        LocalDateTime fromDateTime,
        LocalDateTime toDateTime,
        String timezone,
        MeetingType meetingType,
        String topic,
        String bodyHtml,
        ScheduleInvitationStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
