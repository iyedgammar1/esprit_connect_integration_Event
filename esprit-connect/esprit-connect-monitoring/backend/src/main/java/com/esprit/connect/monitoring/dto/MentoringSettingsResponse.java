package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.HelpOption;
import com.esprit.connect.monitoring.enums.MentoringGoal;

import java.time.LocalDateTime;
import java.util.Set;

public record MentoringSettingsResponse(
        Long id,
        UserSummary user,
        Integer maxMentees,
        Set<HelpOption> offerHelpOptions,
        Set<HelpOption> seekHelpOptions,
        Set<MentoringGoal> offerMentoringGoals,
        Set<MentoringGoal> seekMentoringGoals,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
