package com.esprit.social.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data @Builder @AllArgsConstructor @NoArgsConstructor
public class AiAnswerResponse {
    private String text;            // réponse principale (markdown léger autorisé)
    private List<String> points;    // points-clés (optionnel)
    private List<String> hashtags;  // hashtags (optionnel)
    private String mode;
}
