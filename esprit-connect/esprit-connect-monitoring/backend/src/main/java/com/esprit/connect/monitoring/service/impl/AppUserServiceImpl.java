package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.AppUserRequest;
import com.esprit.connect.monitoring.dto.AppUserResponse;
import com.esprit.connect.monitoring.dto.UserLocationRequest;
import com.esprit.connect.monitoring.dto.UserLocationResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.mapper.AppUserMapper;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.AppUserService;
import com.esprit.connect.monitoring.service.CurrentUserService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class AppUserServiceImpl implements AppUserService {
    private final AppUserRepository appUserRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final AppUserMapper appUserMapper;
    private final CurrentUserService currentUserService;

    public AppUserServiceImpl(AppUserRepository appUserRepository,
                              MentorProfileRepository mentorProfileRepository,
                              AppUserMapper appUserMapper,
                              CurrentUserService currentUserService) {
        this.appUserRepository = appUserRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.appUserMapper = appUserMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AppUserResponse> findAll() {
        return appUserRepository.findAll(Sort.by("firstName").ascending()).stream()
                .map(appUserMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public AppUserResponse findCurrent() {
        return appUserMapper.toResponse(currentUserService.getCurrentUser());
    }

    @Override
    @Transactional(readOnly = true)
    public AppUserResponse findById(Long id) {
        return appUserMapper.toResponse(getEntity(id));
    }

    @Override
    public AppUserResponse create(AppUserRequest request) {
        if (appUserRepository.existsByEmailIgnoreCase(request.email())) {
            throw new BadRequestException("Un utilisateur existe deja avec cet email.");
        }
        AppUser user = new AppUser();
        apply(user, request);
        return appUserMapper.toResponse(appUserRepository.save(user));
    }

    @Override
    public AppUserResponse update(Long id, AppUserRequest request) {
        AppUser user = getEntity(id);
        if (!user.getEmail().equalsIgnoreCase(request.email()) && appUserRepository.existsByEmailIgnoreCase(request.email())) {
            throw new BadRequestException("Un autre utilisateur utilise deja cet email.");
        }
        apply(user, request);
        return appUserMapper.toResponse(appUserRepository.save(user));
    }

    @Override
    @Transactional(readOnly = true)
    public UserLocationResponse findCurrentLocation() {
        return appUserMapper.toLocationResponse(currentUserService.getCurrentUser());
    }

    @Override
    public UserLocationResponse updateCurrentLocation(UserLocationRequest request) {
        AppUser user = currentUserService.getCurrentUser();
        applyLocation(user, request);
        appUserRepository.save(user);
        syncMentorProfileLocation(user);
        return appUserMapper.toLocationResponse(user);
    }

    @Override
    public void delete(Long id) {
        AppUser user = getEntity(id);
        appUserRepository.delete(user);
    }

    private void apply(AppUser user, AppUserRequest request) {
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setRole(request.role());
        user.setAvatarUrl(request.avatarUrl());
        user.setLocationCity(request.locationCity());
        user.setLocationCountry(request.locationCountry());
        user.setLocationLabel(request.locationLabel());
        user.setLocationAddress(request.locationAddress());
        user.setLocationLatitude(request.locationLatitude());
        user.setLocationLongitude(request.locationLongitude());
    }

    private void applyLocation(AppUser user, UserLocationRequest request) {
        user.setLocationLabel(trimToNull(request.locationLabel()));
        user.setLocationAddress(trimToNull(request.locationAddress()));
        user.setLocationCity(trimToNull(request.locationCity()));
        user.setLocationCountry(trimToNull(request.locationCountry()));
        user.setLocationLatitude(request.locationLatitude());
        user.setLocationLongitude(request.locationLongitude());
    }

    private void syncMentorProfileLocation(AppUser user) {
        mentorProfileRepository.findByUserId(user.getId()).ifPresent(profile -> {
            profile.setLatitude(user.getLocationLatitude());
            profile.setLongitude(user.getLocationLongitude());
            if (user.getLocationAddress() != null) {
                profile.setAddress(user.getLocationAddress());
            }
            mentorProfileRepository.save(profile);
        });
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private AppUser getEntity(Long id) {
        return appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable avec id " + id));
    }
}
