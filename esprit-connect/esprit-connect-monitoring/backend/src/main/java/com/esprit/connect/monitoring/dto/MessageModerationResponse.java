package com.esprit.connect.monitoring.dto;

import java.util.List;

public record MessageModerationResponse(
        boolean safeToSend,
        String severity,
        int score,
        List<String> categories,
        List<String> warnings,
        String suggestedRewrite
) {}
