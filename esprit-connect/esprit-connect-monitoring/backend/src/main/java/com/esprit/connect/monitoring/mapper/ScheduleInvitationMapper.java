package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.ScheduleInvitationResponse;
import com.esprit.connect.monitoring.entity.ScheduleInvitation;
import org.springframework.stereotype.Component;

@Component
public class ScheduleInvitationMapper {
    private final AppUserMapper appUserMapper;

    public ScheduleInvitationMapper(AppUserMapper appUserMapper) {
        this.appUserMapper = appUserMapper;
    }

    public ScheduleInvitationResponse toResponse(ScheduleInvitation invitation) {
        if (invitation == null) {
            return null;
        }
        return new ScheduleInvitationResponse(
                invitation.getId(),
                appUserMapper.toSummary(invitation.getSender()),
                appUserMapper.toSummary(invitation.getRecipient()),
                invitation.getMentorProfile() == null ? null : invitation.getMentorProfile().getId(),
                invitation.getFromDateTime(),
                invitation.getToDateTime(),
                invitation.getTimezone(),
                invitation.getMeetingType(),
                invitation.getTopic(),
                invitation.getBodyHtml(),
                invitation.getStatus(),
                invitation.getCreatedAt(),
                invitation.getUpdatedAt()
        );
    }
}
