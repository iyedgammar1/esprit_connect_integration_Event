package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.AiMentorMatchesResponse;

public interface AiMentorMatchingService {
    AiMentorMatchesResponse getAiMentorMatchesForCurrentUser(int limit);
}
