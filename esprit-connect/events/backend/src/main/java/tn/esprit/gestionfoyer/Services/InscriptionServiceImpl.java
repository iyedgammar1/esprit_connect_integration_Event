package tn.esprit.gestionfoyer.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.gestionfoyer.DTOs.InscriptionDTO;
import tn.esprit.gestionfoyer.Entities.Evenement;
import tn.esprit.gestionfoyer.Entities.Inscription;
import tn.esprit.gestionfoyer.Entities.RegistrationStatus;
import tn.esprit.gestionfoyer.Repositories.EvenementRepo;
import tn.esprit.gestionfoyer.Repositories.InscriptionRepo;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InscriptionServiceImpl implements IInscriptionService {

    private final InscriptionRepo inscriptionRepo;
    private final EvenementRepo evenementRepo;

    @Override
    public Inscription inscrire(InscriptionDTO dto) {
        Evenement evenement = evenementRepo.findById(dto.getEvenementId())
                .orElseThrow(() -> new RuntimeException("Événement introuvable avec id: " + dto.getEvenementId()));

        // Check duplicate registration
        if (inscriptionRepo.existsByEmailParticipantAndEvenement_IdEvenement(
                dto.getEmailParticipant(), dto.getEvenementId())) {
            throw new RuntimeException("Vous êtes déjà inscrit(e) à cet événement.");
        }

        // Check capacity
        if (evenement.getMaxParticipants() != null) {
            long count = inscriptionRepo.findByEvenement_IdEvenement(dto.getEvenementId()).size();
            if (count >= evenement.getMaxParticipants()) {
                throw new RuntimeException("L'événement est complet. Capacité maximale atteinte.");
            }
        }

        Inscription inscription = new Inscription();
        inscription.setNomParticipant(dto.getNomParticipant());
        inscription.setPrenomParticipant(dto.getPrenomParticipant());
        inscription.setEmailParticipant(dto.getEmailParticipant());
        inscription.setDateInscription(LocalDateTime.now());
        inscription.setStatus(RegistrationStatus.CONFIRMED);
        inscription.setEvenement(evenement);

        return inscriptionRepo.save(inscription);
    }

    @Override
    public void annulerInscription(long idInscription) {
        inscriptionRepo.deleteById(idInscription);
    }

    @Override
    public List<Inscription> getInscriptionsByEvenement(long evenementId) {
        return inscriptionRepo.findByEvenement_IdEvenement(evenementId);
    }

    @Override
    public List<Inscription> retrieveAllInscriptions() {
        return inscriptionRepo.findAll();
    }
}
