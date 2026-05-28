package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.MentoringSettings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MentoringSettingsRepository extends JpaRepository<MentoringSettings, Long> {
    Optional<MentoringSettings> findByUserId(Long userId);
    boolean existsByUserId(Long userId);
}
