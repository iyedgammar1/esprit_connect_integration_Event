package com.espritconnect.modules.resource.dto.response;

import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResourceResponse {
    private Long id;
    private String title;
    private String description;
    private String documentUrl;
    private String coverImageUrl;
    private Integer itemCount;
    private ResourceStatus status;
    private String adminNote;
    private String authorName;
    private String authorEmail;
    private String authorRole;
    private String processedByName;
    private LocalDateTime processedAt;
    private LocalDateTime createdAt;
    /** ID du dossier parent ; null pour un dossier racine. */
    private Long parentId;
    /** Vrai si l'élément est un dossier (n'a pas de documentUrl). */
    private Boolean isFolder;
}
