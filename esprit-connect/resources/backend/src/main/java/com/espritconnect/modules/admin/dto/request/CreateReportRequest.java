package com.espritconnect.modules.admin.dto.request;

import com.espritconnect.modules.admin.entity.enums.TargetType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateReportRequest {

    @NotNull(message = "Le type de cible est obligatoire")
    private TargetType targetType;

    @NotNull(message = "L'identifiant de la cible est obligatoire")
    @Min(value = 1, message = "L'identifiant doit etre positif")
    private Long targetId;

    @NotBlank(message = "La raison est obligatoire")
    @Size(min = 10, max = 500, message = "La raison doit faire entre 10 et 500 caracteres")
    private String reason;
}
