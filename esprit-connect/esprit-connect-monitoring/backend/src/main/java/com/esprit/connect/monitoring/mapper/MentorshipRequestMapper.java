package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.MentorshipRequestResponse;
import com.esprit.connect.monitoring.entity.MentorshipRequest;
import org.springframework.stereotype.Component;

@Component
public class MentorshipRequestMapper {
    private final MentorProfileMapper mentorProfileMapper;
    private final AppUserMapper appUserMapper;

    public MentorshipRequestMapper(MentorProfileMapper mentorProfileMapper, AppUserMapper appUserMapper) {
        this.mentorProfileMapper = mentorProfileMapper;
        this.appUserMapper = appUserMapper;
    }

    public MentorshipRequestResponse toResponse(MentorshipRequest request) {
        if (request == null) {
            return null;
        }
        return new MentorshipRequestResponse(
                request.getId(),
                mentorProfileMapper.toResponse(request.getMentorProfile()),
                appUserMapper.toSummary(request.getRequester()),
                request.getStatus(),
                request.getMessage(),
                request.getRequestedAt(),
                request.getRespondedAt(),
                request.getRelationship() == null ? null : request.getRelationship().getId(),
                request.getCreatedAt(),
                request.getUpdatedAt()
        );
    }
}
