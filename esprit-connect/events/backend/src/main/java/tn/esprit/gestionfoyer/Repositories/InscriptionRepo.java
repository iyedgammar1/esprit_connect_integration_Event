package tn.esprit.gestionfoyer.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.gestionfoyer.Entities.Inscription;

import java.util.List;

public interface InscriptionRepo extends JpaRepository<Inscription, Long> {
    List<Inscription> findByEvenement_IdEvenement(long evenementId);
    boolean existsByEmailParticipantAndEvenement_IdEvenement(String email, long evenementId);
}
