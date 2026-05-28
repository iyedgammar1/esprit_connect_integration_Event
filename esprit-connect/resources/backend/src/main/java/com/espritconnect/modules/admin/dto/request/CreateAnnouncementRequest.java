package com.espritconnect.modules.admin.dto.request;

import com.espritconnect.modules.admin.entity.enums.AnnouncementAudience;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateAnnouncementRequest {

    @NotBlank(message = "Le titre est obligatoire")
    @Size(min = 3, max = 255, message = "Le titre doit faire entre 3 et 255 caracteres")
    private String title;

    @NotBlank(message = "Le corps est obligatoire")
    @Size(min = 10, max = 5000, message = "Le corps doit faire entre 10 et 5000 caracteres")
    private String body;

    @NotNull(message = "L'audience est obligatoire")
    private AnnouncementAudience audience;

    @NotNull(message = "La date d'expiration est obligatoire")
    @Future(message = "La date d'expiration doit etre dans le futur")
    private LocalDateTime expiresAt;
}
