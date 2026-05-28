package com.espritconnect.modules.resource.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateResourceRequest {

    @NotBlank(message = "Le titre est obligatoire")
    @Size(min = 3, max = 255, message = "Le titre doit faire entre 3 et 255 caracteres")
    private String title;

    @NotBlank(message = "La description est obligatoire")
    @Size(min = 3, max = 5000, message = "La description doit faire entre 3 et 5000 caracteres")
    private String description;

    /**
     * URL du document. Optionnel pour un dossier parent (créé par l'admin),
     * obligatoire pour un fichier enfant ajouté dans un dossier.
     */
    @Size(max = 1000, message = "L'URL ne peut depasser 1000 caracteres")
    private String documentUrl;

    @Size(max = 1000, message = "L'URL de couverture ne peut depasser 1000 caracteres")
    private String coverImageUrl;

    @Min(value = 1, message = "Le nombre d'elements doit etre au moins 1")
    private Integer itemCount;

    /** Id du dossier parent. NULL = création d'un dossier racine (admin uniquement). */
    private Long parentId;
}
