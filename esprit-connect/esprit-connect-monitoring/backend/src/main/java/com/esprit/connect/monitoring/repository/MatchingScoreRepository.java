package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.MatchingScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MatchingScoreRepository extends JpaRepository<MatchingScore, Long> {
    List<MatchingScore> findByUserIdOrderByScoreDesc(Long userId);
    List<MatchingScore> findTop5ByUserIdAndRecommendedTrueOrderByScoreDesc(Long userId);
    Optional<MatchingScore> findByUserIdAndMentorProfileId(Long userId, Long mentorProfileId);
}
