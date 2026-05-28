package tn.esprit.gestionfoyer.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.gestionfoyer.DTOs.EvenementDTO;
import tn.esprit.gestionfoyer.Entities.Evenement;
import tn.esprit.gestionfoyer.Repositories.EvenementRepo;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EvenementServiceImpl implements IEvenementService {

    private final EvenementRepo evenementRepo;

    @Override
    public Evenement addEvenement(EvenementDTO dto) {
        Evenement evenement = new Evenement();
        mapDtoToEntity(dto, evenement);
        return evenementRepo.save(evenement);
    }

    @Override
    public Evenement updateEvenement(long id, EvenementDTO dto) {
        Evenement evenement = evenementRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Événement introuvable avec id: " + id));
        mapDtoToEntity(dto, evenement);
        return evenementRepo.save(evenement);
    }

    @Override
    public void deleteEvenement(long id) {
        // CascadeType.ALL on inscriptions => all registrations deleted automatically
        evenementRepo.deleteById(id);
    }

    @Override
    public Evenement findEvenementById(long id) {
        return evenementRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Événement introuvable avec id: " + id));
    }

    @Override
    public List<Evenement> retrieveAllEvenements() {
        return evenementRepo.findAll();
    }

    @Override
    public List<Evenement> retrieveUpcomingEvenements() {
        return evenementRepo.findByStartDateAfter(LocalDateTime.now());
    }

    // ---- Helper ----
    private void mapDtoToEntity(EvenementDTO dto, Evenement evenement) {
        evenement.setName(dto.getName());
        evenement.setLocation(dto.getLocation());
        evenement.setLinkUrl(dto.getLinkUrl());
        evenement.setEventExternalId(dto.getEventExternalId());
        evenement.setImageUrl(dto.getImageUrl());
        evenement.setStartDate(dto.getStartDate());
        evenement.setEndDate(dto.getEndDate());
        evenement.setDescription(dto.getDescription());
        evenement.setRegistrationOption(dto.getRegistrationOption());
        evenement.setMaxParticipants(dto.getMaxParticipants());
        evenement.setInviteAudience(dto.isInviteAudience());
    }
}
