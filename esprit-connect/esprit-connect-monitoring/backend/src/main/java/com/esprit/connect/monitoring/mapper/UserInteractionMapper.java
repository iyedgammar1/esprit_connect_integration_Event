package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.UserInteractionResponse;
import com.esprit.connect.monitoring.entity.UserInteraction;
import org.springframework.stereotype.Component;

@Component
public class UserInteractionMapper {
    private final AppUserMapper appUserMapper;

    public UserInteractionMapper(AppUserMapper appUserMapper) {
        this.appUserMapper = appUserMapper;
    }

    public UserInteractionResponse toResponse(UserInteraction interaction) {
        if (interaction == null) {
            return null;
        }
        return new UserInteractionResponse(
                interaction.getId(),
                appUserMapper.toSummary(interaction.getActor()),
                appUserMapper.toSummary(interaction.getTargetUser()),
                interaction.getTargetMentorProfile() == null ? null : interaction.getTargetMentorProfile().getId(),
                interaction.getType(),
                interaction.getSummary(),
                interaction.getMetadata(),
                interaction.getOccurredAt(),
                interaction.getCreatedAt(),
                interaction.getUpdatedAt()
        );
    }
}
