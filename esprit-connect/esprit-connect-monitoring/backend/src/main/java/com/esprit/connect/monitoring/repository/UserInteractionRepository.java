package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.UserInteraction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserInteractionRepository extends JpaRepository<UserInteraction, Long> {
    List<UserInteraction> findByActorIdOrderByOccurredAtDesc(Long actorId);
}
