package com.esprit.social.dto.request;

import lombok.Data;

/**
 * Requête générique pour l'assistant IA.
 * mode :
 *   - "summarize"   : résume le contenu, retourne points-clés
 *   - "chat"        : message libre (chatbot)
 *   - "generate"    : génère un post à partir d'un sujet (style optionnel via context)
 *   - "improve"     : corrige orthographe / reformule
 *   - "hashtags"    : suggère des hashtags pertinents
 *   - "career"      : conseils de carrière
 *   - "reply"       : suggère une réponse à un commentaire
 */
@Data
public class AiAskRequest {
    private String mode;
    private String input;
    private String context;
}
