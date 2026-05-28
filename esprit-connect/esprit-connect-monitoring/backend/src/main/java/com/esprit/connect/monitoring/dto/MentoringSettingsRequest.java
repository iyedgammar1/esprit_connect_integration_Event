package com.esprit.connect.monitoring.dto;

import com.esprit.connect.monitoring.enums.HelpOption;
import com.esprit.connect.monitoring.enums.MentoringGoal;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.util.Set;

public record MentoringSettingsRequest(
        Long userId,
        @Min(value = 0, message = "La limite minimum est 0")
        @Max(value = 1, message = "La limite maximum est 1")
        Integer maxMentees,
        Set<HelpOption> offerHelpOptions,
        Set<HelpOption> seekHelpOptions,
        Set<MentoringGoal> offerMentoringGoals,
        Set<MentoringGoal> seekMentoringGoals
) {}
