package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.MenteeLimitRequest;
import com.esprit.connect.monitoring.dto.MentoringSettingsRequest;
import com.esprit.connect.monitoring.dto.MentoringSettingsResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentoringSettings;
import com.esprit.connect.monitoring.enums.HelpOption;
import com.esprit.connect.monitoring.enums.MentoringGoal;
import com.esprit.connect.monitoring.mapper.MentoringSettingsMapper;
import com.esprit.connect.monitoring.repository.MentoringSettingsRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MentoringSettingsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class MentoringSettingsServiceImpl implements MentoringSettingsService {
    private final MentoringSettingsRepository settingsRepository;
    private final MentoringSettingsMapper settingsMapper;
    private final CurrentUserService currentUserService;

    public MentoringSettingsServiceImpl(MentoringSettingsRepository settingsRepository, MentoringSettingsMapper settingsMapper, CurrentUserService currentUserService) {
        this.settingsRepository = settingsRepository;
        this.settingsMapper = settingsMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentoringSettingsResponse> findAll() {
        return settingsRepository.findAll().stream().map(settingsMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MentoringSettingsResponse findById(Long id) {
        return settingsMapper.toResponse(getEntity(id));
    }

    @Override
    @Transactional(readOnly = true)
    public MentoringSettingsResponse findByUserId(Long userId) {
        return settingsMapper.toResponse(settingsRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Parametres de mentoring introuvables pour l'utilisateur " + userId)));
    }

    @Override
    public MentoringSettingsResponse create(MentoringSettingsRequest request) {
        AppUser user = currentUserService.resolveUserOrCurrent(request.userId());
        if (settingsRepository.existsByUserId(user.getId())) {
            throw new BadRequestException("Cet utilisateur possede deja des parametres de mentoring.");
        }
        AppUser current = currentUserService.getCurrentUser();
        MentoringSettings settings = new MentoringSettings();
        settings.setUser(user);
        apply(settings, request);
        settings.setCreatedBy(current);
        settings.setUpdatedBy(current);
        return settingsMapper.toResponse(settingsRepository.save(settings));
    }

    @Override
    public MentoringSettingsResponse update(Long id, MentoringSettingsRequest request) {
        MentoringSettings settings = getEntity(id);
        if (request.userId() != null && !settings.getUser().getId().equals(request.userId())) {
            AppUser newUser = currentUserService.resolveUserOrCurrent(request.userId());
            if (settingsRepository.existsByUserId(newUser.getId())) {
                throw new BadRequestException("Le nouvel utilisateur possede deja des parametres de mentoring.");
            }
            settings.setUser(newUser);
        }
        apply(settings, request);
        settings.setUpdatedBy(currentUserService.getCurrentUser());
        return settingsMapper.toResponse(settingsRepository.save(settings));
    }

    @Override
    public void delete(Long id) {
        settingsRepository.delete(getEntity(id));
    }

    @Override
    @Transactional(readOnly = true)
    public MentoringSettingsResponse findCurrentOrDefault() {
        AppUser current = currentUserService.getCurrentUser();
        return settingsMapper.toResponse(settingsRepository.findByUserId(current.getId())
                .orElseGet(() -> buildDefault(current)));
    }

    @Override
    public MentoringSettingsResponse upsertForCurrentUser(MentoringSettingsRequest request) {
        AppUser current = currentUserService.getCurrentUser();
        MentoringSettings settings = settingsRepository.findByUserId(current.getId())
                .orElseGet(() -> {
                    MentoringSettings created = new MentoringSettings();
                    created.setUser(current);
                    created.setCreatedBy(current);
                    return created;
                });
        apply(settings, request);
        settings.setUpdatedBy(current);
        return settingsMapper.toResponse(settingsRepository.save(settings));
    }

    @Override
    public MentoringSettingsResponse updateMenteeLimit(MenteeLimitRequest request) {
        AppUser current = currentUserService.getCurrentUser();
        MentoringSettings settings = settingsRepository.findByUserId(current.getId())
                .orElseGet(() -> {
                    MentoringSettings created = new MentoringSettings();
                    created.setUser(current);
                    created.setCreatedBy(current);
                    return created;
                });
        settings.setMaxMentees(request.maxMentees());
        settings.setUpdatedBy(current);
        return settingsMapper.toResponse(settingsRepository.save(settings));
    }

    private MentoringSettings buildDefault(AppUser user) {
        MentoringSettings s = new MentoringSettings();
        s.setUser(user);
        s.setMaxMentees(1);
        return s;
    }

    private void apply(MentoringSettings settings, MentoringSettingsRequest request) {
        settings.setMaxMentees(request.maxMentees() == null ? 1 : request.maxMentees());
        settings.setOfferHelpOptions(copyHelp(request.offerHelpOptions()));
        settings.setSeekHelpOptions(copyHelp(request.seekHelpOptions()));
        settings.setOfferMentoringGoals(copyGoal(request.offerMentoringGoals()));
        settings.setSeekMentoringGoals(copyGoal(request.seekMentoringGoals()));
    }

    private Set<HelpOption> copyHelp(Set<HelpOption> source) {
        return source == null ? new LinkedHashSet<>() : new LinkedHashSet<>(source);
    }

    private Set<MentoringGoal> copyGoal(Set<MentoringGoal> source) {
        return source == null ? new LinkedHashSet<>() : new LinkedHashSet<>(source);
    }

    private MentoringSettings getEntity(Long id) {
        return settingsRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parametres de mentoring introuvables avec id " + id));
    }
}
