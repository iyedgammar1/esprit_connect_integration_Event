package com.esprit.social.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.Set;

/**
 * DTO de création d'un Post.
 * Les entités JPA ne sont JAMAIS exposées directement à l'API.
 */
@Data
public class CreatePostRequest {

    @NotBlank(message = "Le contenu du post est obligatoire")
    @Size(min = 1, max = 3000, message = "Le contenu doit faire entre 1 et 3000 caractères")
    private String content;

    @Size(max = 500, message = "L'URL média ne doit pas dépasser 500 caractères")
    private String mediaUrl;

    private String type;

    /** Tags fournis en option (ex: ["java", "springboot"]) – les # sont ignorés */
    private Set<String> tags;
}
