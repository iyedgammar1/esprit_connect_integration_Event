package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.MentoringSettingsResponse;
import com.esprit.connect.monitoring.entity.MentoringSettings;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;

@Component
public class MentoringSettingsMapper {
    private final AppUserMapper appUserMapper;

    public MentoringSettingsMapper(AppUserMapper appUserMapper) {
        this.appUserMapper = appUserMapper;
    }

    public MentoringSettingsResponse toResponse(MentoringSettings settings) {
        if (settings == null) {
            return null;
        }
        return new MentoringSettingsResponse(
                settings.getId(),
                appUserMapper.toSummary(settings.getUser()),
                settings.getMaxMentees(),
                new LinkedHashSet<>(settings.getOfferHelpOptions()),
                new LinkedHashSet<>(settings.getSeekHelpOptions()),
                new LinkedHashSet<>(settings.getOfferMentoringGoals()),
                new LinkedHashSet<>(settings.getSeekMentoringGoals()),
                settings.getCreatedAt(),
                settings.getUpdatedAt()
        );
    }
}
