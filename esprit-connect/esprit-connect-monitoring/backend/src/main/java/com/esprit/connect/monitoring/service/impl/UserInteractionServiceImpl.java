package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.UserInteractionRequest;
import com.esprit.connect.monitoring.dto.UserInteractionResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.UserInteraction;
import com.esprit.connect.monitoring.mapper.UserInteractionMapper;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.repository.UserInteractionRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.UserInteractionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class UserInteractionServiceImpl implements UserInteractionService {
    private final UserInteractionRepository userInteractionRepository;
    private final AppUserRepository appUserRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CurrentUserService currentUserService;
    private final UserInteractionMapper userInteractionMapper;

    public UserInteractionServiceImpl(UserInteractionRepository userInteractionRepository,
                                      AppUserRepository appUserRepository,
                                      MentorProfileRepository mentorProfileRepository,
                                      CurrentUserService currentUserService,
                                      UserInteractionMapper userInteractionMapper) {
        this.userInteractionRepository = userInteractionRepository;
        this.appUserRepository = appUserRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.currentUserService = currentUserService;
        this.userInteractionMapper = userInteractionMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserInteractionResponse> findMine() {
        AppUser current = currentUserService.getCurrentUser();
        return userInteractionRepository.findByActorIdOrderByOccurredAtDesc(current.getId()).stream()
                .map(userInteractionMapper::toResponse)
                .toList();
    }

    @Override
    public UserInteractionResponse record(UserInteractionRequest request) {
        AppUser actor = currentUserService.getCurrentUser();
        AppUser targetUser = request.targetUserId() == null
                ? null
                : appUserRepository.findById(request.targetUserId()).orElse(null);
        MentorProfile targetMentorProfile = request.targetMentorProfileId() == null
                ? null
                : mentorProfileRepository.findById(request.targetMentorProfileId()).orElse(null);

        UserInteraction interaction = new UserInteraction();
        interaction.setActor(actor);
        interaction.setTargetUser(targetUser);
        interaction.setTargetMentorProfile(targetMentorProfile);
        interaction.setType(request.type());
        interaction.setSummary(StringUtils.hasText(request.summary()) ? request.summary().trim() : request.type().name());
        interaction.setMetadata(request.metadata());
        interaction.setOccurredAt(LocalDateTime.now());
        return userInteractionMapper.toResponse(userInteractionRepository.save(interaction));
    }
}
