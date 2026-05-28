package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.enums.PresenceStatus;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.service.PresenceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PresenceServiceImpl implements PresenceService {
    private final AppUserRepository appUserRepository;

    public PresenceServiceImpl(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }

    @Override
    public boolean updatePresence(Long userId, PresenceStatus status) {
        if (userId == null || status == null) {
            return false;
        }
        AppUser user = appUserRepository.findById(userId).orElse(null);
        if (user == null) {
            return false;
        }
        user.setPresenceStatus(status);
        appUserRepository.save(user);
        return true;
    }
}
