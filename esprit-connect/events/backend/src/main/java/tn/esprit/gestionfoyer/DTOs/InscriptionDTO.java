package tn.esprit.gestionfoyer.DTOs;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class InscriptionDTO {

    @NotBlank(message = "Le nom est obligatoire")
    String nomParticipant;

    @NotBlank(message = "Le prénom est obligatoire")
    String prenomParticipant;

    @NotBlank(message = "L'email est obligatoire")
    @Email(message = "Email invalide")
    String emailParticipant;

    @NotNull(message = "L'ID de l'événement est obligatoire")
    Long evenementId;
}
