package com.espritconnect.modules.admin.dto.request;

import com.espritconnect.modules.admin.entity.enums.ReportStatus;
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
public class ProcessReportRequest {

    @NotNull(message = "Le statut est obligatoire")
    private ReportStatus status;

    @Size(max = 1000, message = "La note admin ne peut depasser 1000 caracteres")
    private String adminNote;
}
