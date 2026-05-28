package tn.esprit.gestionfoyer.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.gestionfoyer.Entities.Evenement;

import java.time.LocalDateTime;
import java.util.List;

public interface EvenementRepo extends JpaRepository<Evenement, Long> {
    List<Evenement> findByStartDateAfter(LocalDateTime date);
    List<Evenement> findByNameContainingIgnoreCase(String name);
}
