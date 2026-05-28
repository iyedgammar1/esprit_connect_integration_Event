package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.MentorshipRelationshipResponse;
import com.esprit.connect.monitoring.entity.MentorshipRelationship;
import org.springframework.stereotype.Component;

@Component
public class MentorshipRelationshipMapper {
    private final MentorProfileMapper mentorProfileMapper;
    private final AppUserMapper appUserMapper;

    public MentorshipRelationshipMapper(MentorProfileMapper mentorProfileMapper, AppUserMapper appUserMapper) {
        this.mentorProfileMapper = mentorProfileMapper;
        this.appUserMapper = appUserMapper;
    }

    public MentorshipRelationshipResponse toResponse(MentorshipRelationship relationship) {
        if (relationship == null) {
            return null;
        }
        return new MentorshipRelationshipResponse(
                relationship.getId(),
                relationship.getRequest().getId(),
                mentorProfileMapper.toResponse(relationship.getMentorProfile()),
                appUserMapper.toSummary(relationship.getMentee()),
                relationship.getStatus(),
                relationship.getStartDate(),
                relationship.getEndDate(),
                relationship.getNotes(),
                relationship.getCreatedAt(),
                relationship.getUpdatedAt()
        );
    }
}
