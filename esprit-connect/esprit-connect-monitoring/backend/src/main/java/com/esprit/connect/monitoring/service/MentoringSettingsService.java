package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.MenteeLimitRequest;
import com.esprit.connect.monitoring.dto.MentoringSettingsRequest;
import com.esprit.connect.monitoring.dto.MentoringSettingsResponse;

import java.util.List;

public interface MentoringSettingsService {
    List<MentoringSettingsResponse> findAll();
    MentoringSettingsResponse findById(Long id);
    MentoringSettingsResponse findByUserId(Long userId);
    MentoringSettingsResponse create(MentoringSettingsRequest request);
    MentoringSettingsResponse update(Long id, MentoringSettingsRequest request);
    void delete(Long id);

    /** Returns the current user's settings, creating defaults if none exist yet. */
    MentoringSettingsResponse findCurrentOrDefault();

    /** Creates or updates all settings for the current user in one operation. */
    MentoringSettingsResponse upsertForCurrentUser(MentoringSettingsRequest request);

    /** Updates only the mentee limit for the current user. */
    MentoringSettingsResponse updateMenteeLimit(MenteeLimitRequest request);
}
