package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.enums.PresenceStatus;

public interface PresenceService {
    boolean updatePresence(Long userId, PresenceStatus status);
}
