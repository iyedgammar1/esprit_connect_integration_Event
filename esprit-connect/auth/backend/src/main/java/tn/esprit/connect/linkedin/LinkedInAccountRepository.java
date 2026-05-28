package tn.esprit.connect.linkedin;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LinkedInAccountRepository extends JpaRepository<LinkedInAccountEntity, Long> {
    Optional<LinkedInAccountEntity> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
}
