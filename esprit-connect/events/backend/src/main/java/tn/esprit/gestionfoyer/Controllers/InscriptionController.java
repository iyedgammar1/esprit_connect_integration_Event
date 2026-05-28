package tn.esprit.gestionfoyer.Controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.gestionfoyer.DTOs.InscriptionDTO;
import tn.esprit.gestionfoyer.Entities.Inscription;
import tn.esprit.gestionfoyer.Services.IInscriptionService;

import java.util.List;

@Tag(name = "Gestion des Inscriptions")
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/inscriptions")
public class InscriptionController {

    private final IInscriptionService iInscriptionService;

    @Operation(description = "Récupérer toutes les inscriptions")
    @GetMapping("/retrieve-all")
    public List<Inscription> getAllInscriptions() {
        return iInscriptionService.retrieveAllInscriptions();
    }

    @Operation(description = "Récupérer les inscriptions d'un événement")
    @GetMapping("/by-evenement/{evenementId}")
    public List<Inscription> getInscriptionsByEvenement(@PathVariable long evenementId) {
        return iInscriptionService.getInscriptionsByEvenement(evenementId);
    }

    @Operation(description = "S'inscrire à un événement (RSVP)")
    @PostMapping("/inscrire")
    public Inscription inscrire(@Valid @RequestBody InscriptionDTO dto) {
        return iInscriptionService.inscrire(dto);
    }

    @Operation(description = "Annuler une inscription")
    @DeleteMapping("/annuler/{id}")
    public void annulerInscription(@PathVariable long id) {
        iInscriptionService.annulerInscription(id);
    }
}
