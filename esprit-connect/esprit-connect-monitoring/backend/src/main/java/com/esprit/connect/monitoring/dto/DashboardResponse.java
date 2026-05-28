package com.esprit.connect.monitoring.dto;

import java.util.List;

public record DashboardResponse(
        List<MentorProfileResponse> suggestedMentors,
        List<StatsItemResponse> companies,
        List<StatsItemResponse> industries,
        List<StatsItemResponse> jobFunctions,
        long pendingRequests
) {}
