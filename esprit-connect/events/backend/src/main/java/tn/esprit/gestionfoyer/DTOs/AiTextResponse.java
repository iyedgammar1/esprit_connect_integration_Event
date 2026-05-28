package tn.esprit.gestionfoyer.DTOs;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiTextResponse {
    String content;
    List<String> tags;
}
