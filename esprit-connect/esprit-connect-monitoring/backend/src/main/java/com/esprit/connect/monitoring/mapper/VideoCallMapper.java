package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.VideoCallResponse;
import com.esprit.connect.monitoring.entity.VideoCallSession;
import org.springframework.stereotype.Component;

@Component
public class VideoCallMapper {
    private final AppUserMapper appUserMapper;

    public VideoCallMapper(AppUserMapper appUserMapper) {
        this.appUserMapper = appUserMapper;
    }

    public VideoCallResponse toResponse(VideoCallSession session) {
        if (session == null) {
            return null;
        }
        return new VideoCallResponse(
                session.getId(),
                appUserMapper.toSummary(session.getInitiator()),
                appUserMapper.toSummary(session.getRecipient()),
                session.getMentorProfile() == null ? null : session.getMentorProfile().getId(),
                session.getMeetingId(),
                session.getDisplayName(),
                session.getStatus(),
                session.getStartedAt(),
                session.getEndedAt(),
                session.getDurationSeconds(),
                session.getCreatedAt(),
                session.getUpdatedAt()
        );
    }
}
