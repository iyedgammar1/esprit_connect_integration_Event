package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    boolean existsByEmailIgnoreCase(String email);
    Optional<AppUser> findByEmailIgnoreCase(String email);
    Optional<AppUser> findFirstByRole(UserRole role);
}
