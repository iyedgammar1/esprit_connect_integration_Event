package tn.esprit.connect.registration;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RegistrationRequestRepository extends JpaRepository<RegistrationRequestEntity, Long> {

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndStatus(String email, RegistrationRequestStatus status);

    Optional<RegistrationRequestEntity> findByIdAndStatus(Long id, RegistrationRequestStatus status);

    Page<RegistrationRequestEntity> findByStatus(RegistrationRequestStatus status, Pageable pageable);

    long countByStatus(RegistrationRequestStatus status);
}
