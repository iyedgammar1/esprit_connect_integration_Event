package com.esprit.social.dto.request;

import com.esprit.social.entity.Report;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ReportRequest {

    @NotNull(message = "La raison du signalement est obligatoire")
    private Report.ReportReason reason;

    @Size(max = 500, message = "La description ne doit pas dépasser 500 caractères")
    private String description;
}
