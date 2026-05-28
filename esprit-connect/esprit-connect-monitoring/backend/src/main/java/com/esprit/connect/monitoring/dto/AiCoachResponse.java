package com.esprit.connect.monitoring.dto;

import java.util.List;

public record AiCoachResponse(
        String title,
        String suggestedMessage,
        List<String> actionItems,
        List<String> suggestedQuestions,
        List<String> warnings
) {}
