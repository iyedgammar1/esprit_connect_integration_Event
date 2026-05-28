package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.AiMentorMatchesResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.MentoringSettings;
import com.esprit.connect.monitoring.enums.MentorMatchingMode;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.repository.MentoringSettingsRepository;
import com.esprit.connect.monitoring.service.AiMentorMatchingService;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MentorMatchingProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AiMentorMatchingServiceImpl implements AiMentorMatchingService {
    private final CurrentUserService currentUserService;
    private final MentorProfileRepository mentorProfileRepository;
    private final MentoringSettingsRepository mentoringSettingsRepository;
    private final MentorMatchingProvider ruleBasedProvider;

    public AiMentorMatchingServiceImpl(CurrentUserService currentUserService,
                                       MentorProfileRepository mentorProfileRepository,
                                       MentoringSettingsRepository mentoringSettingsRepository,
                                       List<MentorMatchingProvider> providers) {
        this.currentUserService = currentUserService;
        this.mentorProfileRepository = mentorProfileRepository;
        this.mentoringSettingsRepository = mentoringSettingsRepository;
        this.ruleBasedProvider = providers.stream()
                .filter(provider -> provider.mode() == MentorMatchingMode.RULE_BASED)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("RULE_BASED mentor matching provider is missing"));
    }

    @Override
    public AiMentorMatchesResponse getAiMentorMatchesForCurrentUser(int limit) {
        AppUser current = currentUserService.getCurrentUser();
        MentorProfile currentProfile = mentorProfileRepository.findByUserId(current.getId()).orElse(null);
        MentoringSettings currentSettings = mentoringSettingsRepository.findByUserId(current.getId()).orElse(null);
        Map<Long, MentoringSettings> settingsByUserId = mentoringSettingsRepository.findAll().stream()
                .collect(Collectors.toMap(settings -> settings.getUser().getId(), Function.identity(), (left, right) -> left));
        List<MentorProfile> mentors = mentorProfileRepository.findAll().stream()
                .filter(MentorProfile::isAvailable)
                .filter(profile -> !profile.getUser().getId().equals(current.getId()))
                .toList();

        int safeLimit = limit <= 0 ? 5 : Math.min(limit, 10);
        return new AiMentorMatchesResponse(
                ruleBasedProvider.mode().name(),
                ruleBasedProvider.getMatches(current, currentProfile, currentSettings, mentors, settingsByUserId, safeLimit)
        );
    }
}
