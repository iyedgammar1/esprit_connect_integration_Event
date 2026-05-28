package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.AiMentorMatchResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.MentoringSettings;
import com.esprit.connect.monitoring.enums.MentorMatchingMode;

import java.util.List;
import java.util.Map;

public interface MentorMatchingProvider {
    MentorMatchingMode mode();

    List<AiMentorMatchResponse> getMatches(
            AppUser currentUser,
            MentorProfile currentProfile,
            MentoringSettings currentSettings,
            List<MentorProfile> mentors,
            Map<Long, MentoringSettings> settingsByUserId,
            int limit
    );
}
