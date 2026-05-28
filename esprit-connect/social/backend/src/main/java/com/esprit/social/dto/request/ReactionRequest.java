package com.esprit.social.dto.request;

import com.esprit.social.entity.Reaction;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReactionRequest {

    @NotNull(message = "Le type de réaction est obligatoire")
    private Reaction.ReactionType type;
}
