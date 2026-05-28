package com.esprit.social.repository;

import com.esprit.social.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    Page<User> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /** Recherche par nom ou email */
    @Query("SELECT u FROM User u WHERE LOWER(u.fullName) LIKE LOWER(CONCAT('%',:kw,'%')) OR LOWER(u.email) LIKE LOWER(CONCAT('%',:kw,'%'))")
    Page<User> searchByKeyword(@org.springframework.data.repository.query.Param("kw") String keyword, Pageable pageable);

    /** Pour la détection de @mentions */
    @Query("SELECT u FROM User u WHERE LOWER(u.fullName) LIKE LOWER(CONCAT(:name, '%'))")
    List<User> findByFullNameStartingWithIgnoreCase(@org.springframework.data.repository.query.Param("name") String name);

    /** Répartition des utilisateurs par rôle */
    @Query("SELECT u.role, COUNT(u) FROM User u GROUP BY u.role")
    List<Object[]> countByRole();
}
