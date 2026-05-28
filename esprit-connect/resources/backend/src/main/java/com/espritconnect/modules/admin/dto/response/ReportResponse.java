package com.espritconnect.modules.admin.dto.response;

import com.espritconnect.modules.admin.entity.enums.ReportStatus;
import com.espritconnect.modules.admin.entity.enums.TargetType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {
    private Long id;
    private TargetType targetType;
    private Long targetId;
    private String reason;
    private ReportStatus status;
    private String adminNote;
    private String reporterName;
    private String reporterEmail;
    private String processedByName;
    private LocalDateTime processedAt;
    private LocalDateTime createdAt;
}
