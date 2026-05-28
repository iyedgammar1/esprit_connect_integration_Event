package tn.esprit.connect.user.dto;

import java.util.Map;

public record RegistrationStatsResponse(
        long totalUsers,
        Map<String, Long> usersByStatus,
        Map<String, Long> usersByRole,
        long pendingAdminReview
) {}
