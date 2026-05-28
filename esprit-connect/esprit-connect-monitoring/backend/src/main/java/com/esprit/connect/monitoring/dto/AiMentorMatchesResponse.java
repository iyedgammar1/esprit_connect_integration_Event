package com.esprit.connect.monitoring.dto;

import java.util.List;

public record AiMentorMatchesResponse(
        String strategy,
        List<AiMentorMatchResponse> matches
) {}
