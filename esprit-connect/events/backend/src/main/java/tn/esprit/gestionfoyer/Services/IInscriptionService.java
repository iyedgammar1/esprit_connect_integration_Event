package tn.esprit.gestionfoyer.Services;

import tn.esprit.gestionfoyer.DTOs.InscriptionDTO;
import tn.esprit.gestionfoyer.Entities.Inscription;

import java.util.List;

public interface IInscriptionService {
    Inscription inscrire(InscriptionDTO dto);
    void annulerInscription(long idInscription);
    List<Inscription> getInscriptionsByEvenement(long evenementId);
    List<Inscription> retrieveAllInscriptions();
}
