package com.esprit.social.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateCommentRequest {

    @NotBlank(message = "Le commentaire ne peut pas être vide")
    @Size(min = 1, max = 1000, message = "Le commentaire doit faire entre 1 et 1000 caractères")
    private String content;

    /** Si renseigné : c'est une réponse à ce commentaire parent */
    private Long parentCommentId;
}
