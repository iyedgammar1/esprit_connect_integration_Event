package tn.esprit.gestionfoyer.DTOs;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class EvenementDTO {

    @NotBlank(message = "Le nom de l'événement est obligatoire")
    String name;

    String location;
    String linkUrl;
    String eventExternalId;

    String imageUrl;  // base64 or URL

    @NotNull(message = "La date de début est obligatoire")
    LocalDateTime startDate;

    @NotNull(message = "La date de fin est obligatoire")
    LocalDateTime endDate;

    String description;
    String registrationOption;
    Integer maxParticipants;
    boolean inviteAudience;
}
