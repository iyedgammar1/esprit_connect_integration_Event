package com.espritconnect.modules.resource.dto.request;

import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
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
public class ProcessResourceRequest {

    @NotNull(message = "Le statut est obligatoire")
    private ResourceStatus status;

    @Size(max = 1000, message = "La note admin ne peut depasser 1000 caracteres")
    private String adminNote;
}
