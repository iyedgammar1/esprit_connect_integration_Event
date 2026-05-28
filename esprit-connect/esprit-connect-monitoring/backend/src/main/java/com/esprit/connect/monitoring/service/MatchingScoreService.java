package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.MatchingScoreRequest;
import com.esprit.connect.monitoring.dto.MatchingScoreResponse;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;

import java.util.List;

public interface MatchingScoreService {
    List<MatchingScoreResponse> findMine();
    List<MentorProfileResponse> findRecommendations();
    MatchingScoreResponse upsert(MatchingScoreRequest request);
    void recalculateForCurrentUser();
}
