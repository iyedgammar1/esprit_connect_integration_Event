package tn.esprit.gestionfoyer.Services;

import tn.esprit.gestionfoyer.DTOs.EvenementDTO;
import tn.esprit.gestionfoyer.Entities.Evenement;

import java.util.List;

public interface IEvenementService {
    Evenement addEvenement(EvenementDTO dto);
    Evenement updateEvenement(long id, EvenementDTO dto);
    void deleteEvenement(long id);
    Evenement findEvenementById(long id);
    List<Evenement> retrieveAllEvenements();
    List<Evenement> retrieveUpcomingEvenements();
}
