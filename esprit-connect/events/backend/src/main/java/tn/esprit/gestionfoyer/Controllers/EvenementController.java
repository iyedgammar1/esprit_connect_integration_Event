package tn.esprit.gestionfoyer.Controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.gestionfoyer.DTOs.EvenementDTO;
import tn.esprit.gestionfoyer.Entities.Evenement;
import tn.esprit.gestionfoyer.Services.IEvenementService;

import java.util.List;

@Tag(name = "Gestion des Événements")
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/evenements")
public class EvenementController {

    private final IEvenementService iEvenementService;

    @Operation(description = "Récupérer tous les événements")
    @GetMapping("/retrieve-all")
    public List<Evenement> getAllEvenements() {
        return iEvenementService.retrieveAllEvenements();
    }

    @Operation(description = "Récupérer les événements à venir")
    @GetMapping("/upcoming")
    public List<Evenement> getUpcomingEvenements() {
        return iEvenementService.retrieveUpcomingEvenements();
    }

    @Operation(description = "Récupérer un événement par ID")
    @GetMapping("/retrieve/{id}")
    public Evenement getEvenementById(@PathVariable long id) {
        return iEvenementService.findEvenementById(id);
    }

    @Operation(description = "Créer un nouvel événement")
    @PostMapping("/add")
    public Evenement addEvenement(@Valid @RequestBody EvenementDTO dto) {
        return iEvenementService.addEvenement(dto);
    }

    @Operation(description = "Mettre à jour un événement")
    @PutMapping("/update/{id}")
    public Evenement updateEvenement(@PathVariable long id, @Valid @RequestBody EvenementDTO dto) {
        return iEvenementService.updateEvenement(id, dto);
    }

    @Operation(description = "Supprimer un événement (et toutes ses inscriptions)")
    @DeleteMapping("/delete/{id}")
    public void deleteEvenement(@PathVariable long id) {
        iEvenementService.deleteEvenement(id);
    }
}
