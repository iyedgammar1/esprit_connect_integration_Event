package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.MatchingScoreResponse;
import com.esprit.connect.monitoring.entity.MatchingScore;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;

@Component
public class MatchingScoreMapper {
    private final AppUserMapper appUserMapper;
    private final MentorProfileMapper mentorProfileMapper;

    public MatchingScoreMapper(AppUserMapper appUserMapper, MentorProfileMapper mentorProfileMapper) {
        this.appUserMapper = appUserMapper;
        this.mentorProfileMapper = mentorProfileMapper;
    }

    public MatchingScoreResponse toResponse(MatchingScore score) {
        if (score == null) {
            return null;
        }
        return new MatchingScoreResponse(
                score.getId(),
                appUserMapper.toSummary(score.getUser()),
                mentorProfileMapper.toResponse(score.getMentorProfile()),
                score.getScore(),
                score.isRecommended(),
                score.getReasons() == null ? new LinkedHashSet<>() : new LinkedHashSet<>(score.getReasons()),
                score.getCalculatedAt(),
                score.getCreatedAt(),
                score.getUpdatedAt()
        );
    }
}
