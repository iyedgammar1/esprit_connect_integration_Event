package tn.esprit.connect.user.dto;

import java.util.List;

public record PendingRegistrationsResponse(
        long pendingCount,
        List<UserResponse> recentPending
) {}
