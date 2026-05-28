package tn.esprit.gestionfoyer.DTOs;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiEventRequest {
    String name;
    String location;
    String startDate;
    String endDate;
    String description;
    String registrationOption;
    Integer maxParticipants;
}
