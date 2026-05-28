package tn.esprit.gestionfoyer.Entities;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "inscription")
public class Inscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    long idInscription;

    @Column(nullable = false)
    String nomParticipant;

    @Column(nullable = false)
    String prenomParticipant;

    @Column(nullable = false)
    String emailParticipant;

    LocalDateTime dateInscription;

    @Enumerated(EnumType.STRING)
    RegistrationStatus status;

    @ManyToOne
    @JoinColumn(name = "evenement_id", nullable = false)
    @JsonIgnoreProperties("inscriptions")
    Evenement evenement;
}
