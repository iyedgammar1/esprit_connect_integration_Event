package tn.esprit.connect.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<UserEntity> findByProviderId(String providerId);

    Page<UserEntity> findByStatus(AccountStatus status, Pageable pageable);

    long countByStatus(AccountStatus status);

    long countByRole(RoleName role);

    @Query("SELECT u.role, COUNT(u) FROM UserEntity u GROUP BY u.role")
    java.util.List<Object[]> countByRole();

    @Query("SELECT u.status, COUNT(u) FROM UserEntity u GROUP BY u.status")
    java.util.List<Object[]> countByStatusGrouped();
}
