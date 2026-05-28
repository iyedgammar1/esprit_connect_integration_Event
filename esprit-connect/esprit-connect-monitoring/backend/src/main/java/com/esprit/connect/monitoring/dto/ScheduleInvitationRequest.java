package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.MeetingType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record ScheduleInvitationRequest(
        @NotNull(message = "Le destinataire est obligatoire") Long recipientId,
        Long mentorProfileId,
        @NotNull(message = "La date de debut est obligatoire") LocalDateTime fromDateTime,
        @NotNull(message = "La date de fin est obligatoire") LocalDateTime toDateTime,
        @NotBlank(message = "Le fuseau horaire est obligatoire") @Size(max = 80) String timezone,
        @NotNull(message = "Le type de reunion est obligatoire") MeetingType meetingType,
        @NotBlank(message = "Le sujet est obligatoire") @Size(max = 250) String topic,
        @Size(max = 8000) String bodyHtml
) {}
