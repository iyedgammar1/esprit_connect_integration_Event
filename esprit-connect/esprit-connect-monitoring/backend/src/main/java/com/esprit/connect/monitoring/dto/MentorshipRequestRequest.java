package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.RequestStatus;
import jakarta.validation.constraints.Size;

public record MentorshipRequestRequest(
        Long mentorProfileId,
        Long requesterId,
        @Size(max = 1200) String message,
        RequestStatus status
) {}
