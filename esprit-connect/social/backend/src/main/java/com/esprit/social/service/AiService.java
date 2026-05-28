package com.esprit.social.service;

import com.esprit.social.dto.request.AiAskRequest;
import com.esprit.social.dto.response.AiAnswerResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@Slf4j
public class AiService {

    @Value("${app.ai.provider:ollama}")
    private String provider;

    @Value("${app.ai.gemini.api-key:}")
    private String geminiKey;

    @Value("${app.ai.gemini.model:gemini-1.5-flash}")
    private String geminiModel;

    @Value("${app.ai.ollama.base-url:http://localhost:11434}")
    private String ollamaBaseUrl;

    @Value("${app.ai.ollama.model:llama3.2:3b}")
    private String ollamaModel;

    private final RestTemplate rest = buildRestTemplate();

    private static RestTemplate buildRestTemplate() {
        RestTemplate rt = new RestTemplate();
        rt.getMessageConverters().stream()
            .filter(c -> c instanceof StringHttpMessageConverter)
            .map(c -> (StringHttpMessageConverter) c)
            .forEach(c -> c.setDefaultCharset(StandardCharsets.UTF_8));
        return rt;
    }

    public AiAnswerResponse ask(AiAskRequest req) {
        String mode = req.getMode() == null ? "chat" : req.getMode().toLowerCase();
        String input = req.getInput() == null ? "" : req.getInput().trim();
        String context = req.getContext() == null ? "" : req.getContext().trim();

        try {
            if ("ollama".equalsIgnoreCase(provider)) {
                return callOllama(mode, input, context);
            } else if ("gemini".equalsIgnoreCase(provider) && geminiKey != null && !geminiKey.isBlank()) {
                return callGemini(mode, input, context);
            } else {
                return mockAnswer(mode, input, context);
            }
        } catch (Exception e) {
            log.warn("Erreur appel IA ({}), retour au mock : {}", provider, e.getMessage());
            return mockAnswer(mode, input, context);
        }
    }

    /** Vérifie si Ollama est disponible et retourne les modèles installés */
    @SuppressWarnings("unchecked")
    public Map<String, Object> getStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("provider", provider);
        status.put("ollamaModel", ollamaModel);
        if ("ollama".equalsIgnoreCase(provider)) {
            try {
                Map<String, Object> resp = rest.getForObject(ollamaBaseUrl + "/api/tags", Map.class);
                List<?> models = resp != null ? (List<?>) resp.get("models") : List.of();
                status.put("ollamaRunning", true);
                status.put("modelsInstalled", models != null ? models.size() : 0);
                boolean hasModel = models != null && models.stream().anyMatch(m -> {
                    if (m instanceof Map<?,?> map) {
                        Object name = map.get("name");
                        return name != null && name.toString().startsWith(ollamaModel.split(":")[0]);
                    }
                    return false;
                });
                status.put("modelReady", hasModel);
                status.put("pullCommand", hasModel ? null : "ollama pull " + ollamaModel);
            } catch (Exception e) {
                status.put("ollamaRunning", false);
                status.put("modelReady", false);
                status.put("error", "Ollama non accessible : " + e.getMessage());
            }
        } else {
            status.put("modelReady", "gemini".equalsIgnoreCase(provider) && geminiKey != null && !geminiKey.isBlank());
        }
        return status;
    }

    // ────────────────────────── Ollama ──────────────────────────
    @SuppressWarnings("unchecked")
    private AiAnswerResponse callOllama(String mode, String input, String context) {
        String systemPrompt = buildSystemPrompt(mode);
        String userPrompt   = buildUserContent(mode, input, context);
        String url = ollamaBaseUrl + "/api/chat";

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        messages.add(Map.of("role", "user",   "content", userPrompt));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model",   ollamaModel);
        body.put("messages", messages);
        body.put("stream",  false);
        if ("translate".equals(mode)) {
            body.put("options", Map.of("temperature", 0.2, "num_predict", 600));
        } else {
            body.put("options", Map.of("temperature", 0.3, "num_predict", 200, "stop", List.of("---", "\n---", "Utilisateur :", "\n\nUtilisateur", "\n\nEn ", "En deux", "En trois", "Inspir")));
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("application", "json", StandardCharsets.UTF_8));
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        Map<String, Object> resp = rest.postForObject(url, entity, Map.class);
        String text = "";
        if (resp != null) {
            Map<String, Object> message = (Map<String, Object>) resp.get("message");
            if (message != null && message.get("content") != null) {
                text = message.get("content").toString();
            }
        }
        log.info("Ollama ({}) repondu ({} chars)", ollamaModel, text.length());
        return packageAnswer(mode, text);
    }

    private String buildSystemPrompt(String mode) {
        return switch (mode) {
            case "career"   -> "You are a career advisor for Esprit engineering school students in Tunisia. Reply in French, concretely, in 3-5 sentences. Do not roleplay or create fictional scenarios.";
            case "hashtags" -> "You are a social media expert. Reply ONLY with 5-8 hashtags separated by commas, no # symbol, no other text, nothing else.";
            case "improve"  -> "You are a text editor. Rewrite the given text with correct spelling and grammar, more professional. Reply ONLY with the corrected text, no comments.";
            case "summarize"-> "You are a summarizer. Reply in French with a 2-3 sentence summary followed by 3 bullet points starting with '-'. Be concise. No fictional content.";
            case "generate" -> "You are a social media post writer for Esprit Connect (Tunisian engineering school). Write one professional post in French, 80-120 words, add 2-3 hashtags at the end. No fictional dialogues.";
            case "translate"-> "You are a professional translator. Translate the user's text into the target language given in the system prompt context. Reply ONLY with the translated text — no explanations, no quotes, no language labels, no transliteration. Preserve hashtags, mentions, emojis and line breaks.";
            default         -> "You are a helpful assistant for Esprit Connect social network. Reply in French in 1-2 sentences maximum. Be direct and concise. Never create fictional dialogues, personas, or roleplay scenarios.";
        };
    }

    private String buildUserContent(String mode, String input, String context) {
        return switch (mode) {
            case "summarize" -> "Summarize this text:\n\n" + input;
            case "generate"  -> "Write a post about: " + input + (context.isBlank() ? "" : ". Tone: " + context);
            case "improve"   -> input;
            case "hashtags"  -> input;
            case "career"    -> input;
            case "reply"     -> "Suggest a polite 1-sentence reply to: " + input + (context.isBlank() ? "" : " (post context: " + context + ")");
            case "translate" -> "Target language: " + (context.isBlank() ? "English" : languageName(context)) + ".\nText:\n" + input;
            default          -> input;
        };
    }

    // ────────────────────────── Gemini ──────────────────────────
    @SuppressWarnings("unchecked")
    private AiAnswerResponse callGemini(String mode, String input, String context) {
        String prompt = buildPrompt(mode, input, context);
        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiKey;

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("temperature", 0.7, "maxOutputTokens", 800)
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        Map<String, Object> resp = rest.postForObject(url, entity, Map.class);
        String text = extractGeminiText(resp);
        return packageAnswer(mode, text);
    }

    @SuppressWarnings("unchecked")
    private String extractGeminiText(Map<String, Object> resp) {
        if (resp == null) return "";
        List<Map<String, Object>> candidates = (List<Map<String, Object>>) resp.get("candidates");
        if (candidates == null || candidates.isEmpty()) return "";
        Map<String, Object> content = (Map<String, Object>) candidates.get(0).get("content");
        if (content == null) return "";
        List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
        if (parts == null || parts.isEmpty()) return "";
        Object t = parts.get(0).get("text");
        return t == null ? "" : t.toString();
    }

    private String buildPrompt(String mode, String input, String context) {
        return switch (mode) {
            case "summarize" -> "Résume le texte suivant en français, en 2-3 phrases puis donne 3 à 5 points-clés sous forme de liste à puces commençant par '- '.\n\nTEXTE:\n" + input;
            case "generate" -> "Rédige un post professionnel pour un réseau social étudiant (Esprit Connect) sur le sujet suivant. Ton inspirant, 80-150 mots, en français, ajoute 2-3 hashtags pertinents à la fin.\n\nSUJET: " + input + (context.isBlank() ? "" : "\nSTYLE: " + context);
            case "improve" -> "Corrige l'orthographe, la grammaire et reformule le texte suivant pour le rendre plus clair et professionnel, sans changer le sens. Réponds uniquement avec le texte amélioré.\n\nTEXTE: " + input;
            case "hashtags" -> "Suggère 5 à 8 hashtags pertinents (sans #) pour le contenu suivant. Sépare-les par des virgules, sans autre texte.\n\nCONTENU: " + input;
            case "career" -> "Tu es un conseiller carrière pour étudiants de l'école Esprit (Tunisie, informatique). Réponds en français, concrètement, en 4-8 phrases.\n\nQUESTION: " + input;
            case "reply" -> "Suggère une réponse polie et constructive en français (1-2 phrases) au commentaire suivant" + (context.isBlank() ? "" : ", dans le contexte de ce post : " + context) + ".\n\nCOMMENTAIRE: " + input;
            case "translate" -> "Traduis le texte suivant en " + (context.isBlank() ? "anglais" : languageName(context)) + ". Réponds uniquement avec la traduction, sans commentaire, sans guillemets, en conservant hashtags, mentions, emojis et sauts de ligne.\n\nTEXTE:\n" + input;
            default -> "Tu es l'assistant IA d'Esprit Connect (réseau social étudiant). Réponds en français, de manière utile et concise (2-6 phrases).\n\nUTILISATEUR: " + input;
        };
    }

    private String languageName(String code) {
        return switch (code.toLowerCase().trim()) {
            case "fr", "french", "français" -> "French";
            case "en", "english", "anglais" -> "English";
            case "ar", "arabic", "arabe"    -> "Arabic";
            case "es", "spanish", "espagnol"-> "Spanish";
            case "de", "german", "allemand" -> "German";
            case "it", "italian", "italien" -> "Italian";
            default                          -> code;
        };
    }

    private AiAnswerResponse packageAnswer(String mode, String rawText) {
        AiAnswerResponse.AiAnswerResponseBuilder b = AiAnswerResponse.builder().mode(mode).text(rawText.trim());
        if ("summarize".equals(mode)) {
            b.points(extractBullets(rawText));
        } else if ("hashtags".equals(mode)) {
            List<String> tags = Arrays.stream(rawText.split("[,\\n]"))
                    .map(s -> s.replaceAll("[#\\s.]", "").trim())
                    .filter(s -> !s.isEmpty() && s.length() <= 30)
                    .limit(8).toList();
            b.hashtags(tags);
        }
        return b.build();
    }

    private List<String> extractBullets(String text) {
        List<String> out = new ArrayList<>();
        for (String line : text.split("\\r?\\n")) {
            String t = line.trim();
            if (t.startsWith("- ") || t.startsWith("• ") || t.matches("^\\d+[.)]\\s.*")) {
                out.add(t.replaceFirst("^[-•\\d.)\\s]+", "").trim());
            }
        }
        return out;
    }

    // ────────────────────────── Mock ──────────────────────────
    private AiAnswerResponse mockAnswer(String mode, String input, String context) {
        return switch (mode) {
            case "summarize" -> mockSummarize(input);
            case "generate"  -> mockGenerate(input, context);
            case "improve"   -> mockImprove(input);
            case "hashtags"  -> mockHashtags(input);
            case "career"    -> mockCareer(input);
            case "reply"     -> mockReply(input);
            case "translate" -> AiAnswerResponse.builder().mode("translate")
                                    .text("[Traduction indisponible — Ollama hors ligne]\n\n" + input).build();
            default          -> mockChat(input);
        };
    }

    private AiAnswerResponse mockSummarize(String text) {
        if (text.isBlank()) {
            return AiAnswerResponse.builder().mode("summarize")
                    .text("Aucun contenu à résumer.").points(List.of()).build();
        }
        String[] sentences = text.split("(?<=[.!?])\\s+");
        String summary = Arrays.stream(sentences).limit(2)
                .collect(Collectors.joining(" "));
        if (summary.length() > 300) summary = summary.substring(0, 297) + "…";

        List<String> points = new ArrayList<>();
        for (String s : sentences) {
            String t = s.trim();
            if (t.length() > 30 && t.length() < 200 && points.size() < 4) {
                points.add(t.length() > 120 ? t.substring(0, 117) + "…" : t);
            }
        }
        if (points.isEmpty()) points.add(text.length() > 100 ? text.substring(0, 97) + "…" : text);

        return AiAnswerResponse.builder().mode("summarize")
                .text("📝 **Résumé** : " + summary + "\n\n*(Mode démo — branchez une clé Gemini dans application.properties pour une vraie IA)*")
                .points(points).build();
    }

    private AiAnswerResponse mockGenerate(String topic, String style) {
        String styleLabel = style.isBlank() ? "professionnel" : style;
        String text = String.format(
            "🚀 Aujourd'hui, je voulais partager quelques réflexions sur **%s**.\n\n" +
            "C'est un sujet passionnant qui transforme notre manière de travailler et d'apprendre à Esprit. " +
            "Au-delà des aspects techniques, c'est surtout une opportunité de grandir, d'échanger et de construire ensemble.\n\n" +
            "Et vous, quelle est votre expérience avec %s ? Partagez en commentaire ! 👇\n\n" +
            "#Esprit #%s #Apprentissage\n\n*(Mode démo, style : %s)*",
            topic, topic, topic.replaceAll("\\s+", ""), styleLabel);
        return AiAnswerResponse.builder().mode("generate").text(text).build();
    }

    private AiAnswerResponse mockImprove(String input) {
        if (input.isBlank()) return AiAnswerResponse.builder().mode("improve").text("(Texte vide)").build();
        String improved = input.trim()
                .replace(" .", ".").replace(" ,", ",")
                .replaceAll("\\s+", " ")
                .replaceAll("(?i)\\bje suis\\b", "Je suis")
                .replaceAll("(?i)\\bcest\\b", "c'est");
        if (!improved.isEmpty() && Character.isLowerCase(improved.charAt(0))) {
            improved = Character.toUpperCase(improved.charAt(0)) + improved.substring(1);
        }
        if (!improved.endsWith(".") && !improved.endsWith("!") && !improved.endsWith("?")) improved += ".";
        return AiAnswerResponse.builder().mode("improve")
                .text(improved + "\n\n*(Mode démo — la vraie IA reformulera plus finement)*").build();
    }

    private AiAnswerResponse mockHashtags(String content) {
        Set<String> tags = new LinkedHashSet<>();
        tags.add("Esprit"); tags.add("EspritConnect");
        Map<String, String> keywords = new LinkedHashMap<>();
        keywords.put("angular", "Angular");  keywords.put("spring", "SpringBoot");
        keywords.put("java", "Java");        keywords.put("react", "React");
        keywords.put("python", "Python");    keywords.put("devops", "DevOps");
        keywords.put("stage", "Stage");      keywords.put("emploi", "Emploi");
        keywords.put("projet", "Projet");    keywords.put("data", "Data");
        keywords.put("ai", "AI");
        String low = content.toLowerCase();
        keywords.forEach((k, v) -> { if (low.contains(k)) tags.add(v); });

        Pattern p = Pattern.compile("\\b([A-Z][a-zA-Z]{3,15})\\b");
        Matcher m = p.matcher(content);
        while (m.find() && tags.size() < 8) tags.add(m.group(1));

        List<String> result = new ArrayList<>(tags);
        if (result.size() > 6) result = result.subList(0, 6);
        return AiAnswerResponse.builder().mode("hashtags")
                .text("Voici quelques hashtags suggérés :")
                .hashtags(result).build();
    }

    private AiAnswerResponse mockCareer(String question) {
        String q = question.toLowerCase();
        String advice;
        if (q.contains("stage")) {
            advice = "Pour décrocher un bon stage :\n\n" +
                    "1. **Soignez votre CV** — projets concrets, technos maîtrisées, lien GitHub\n" +
                    "2. **Profil LinkedIn complet** avec une photo pro et un titre clair\n" +
                    "3. **Candidatez tôt** (octobre-décembre pour stages d'été)\n" +
                    "4. **Préparez 2-3 projets persos** dont vous pouvez parler 5 minutes chacun\n" +
                    "5. **Réseau Esprit** — anciens diplômés, événements, forums emploi";
        } else if (q.contains("cv") || q.contains("entretien")) {
            advice = "Quelques conseils essentiels :\n\n" +
                    "- Préparez vos **réalisations** plutôt que vos tâches\n" +
                    "- Méthode **STAR** : Situation, Tâche, Action, Résultat chiffré\n" +
                    "- Renseignez-vous **profondément** sur l'entreprise\n" +
                    "- Posez 2-3 questions intelligentes à la fin\n" +
                    "- Suivez avec un email de remerciement dans les 24h";
        } else if (q.contains("angular") || q.contains("frontend")) {
            advice = "Pour percer en frontend Angular :\n\n" +
                    "- Maîtrisez **TypeScript, RxJS, Signals** (Angular 17+)\n" +
                    "- Construisez **3-4 apps complètes** avec API réelle\n" +
                    "- Apprenez les **tests** (Jest/Karma) et **CI/CD**\n" +
                    "- Suivez la **performance** : lazy loading, change detection\n" +
                    "- Contribuez à un projet open-source pour le portfolio";
        } else {
            advice = "Pour avancer dans votre carrière tech :\n\n" +
                    "- **Spécialisez-vous** progressivement (full-stack puis un domaine)\n" +
                    "- **Construisez en public** — projets sur GitHub, articles, tweets\n" +
                    "- **Mentorat** — trouvez un alumni Esprit dans votre domaine\n" +
                    "- **Anglais technique** indispensable\n" +
                    "- **Soft skills** : communication, gestion projet, travail en équipe";
        }
        return AiAnswerResponse.builder().mode("career")
                .text(advice + "\n\n*(Mode démo — Gemini donnera des conseils personnalisés)*").build();
    }

    private AiAnswerResponse mockReply(String comment) {
        String reply = "Merci pour votre commentaire ! 😊 " +
                (comment.length() > 50
                        ? "Votre point de vue est intéressant — je vais y réfléchir et reviendrai vers vous."
                        : "Je suis content que cela résonne avec vous !");
        return AiAnswerResponse.builder().mode("reply").text(reply + "\n\n*(Mode démo)*").build();
    }

    private AiAnswerResponse mockChat(String message) {
        String low = message.toLowerCase();
        String reply;
        if (low.contains("bonjour") || low.contains("salut") || low.contains("hello")) {
            reply = "Bonjour ! 👋 Je suis l'assistant IA d'Esprit Connect. Je peux **résumer** des posts, **rédiger** pour vous, **corriger** votre texte, suggérer des **hashtags** ou donner des conseils carrière. Que puis-je faire pour vous ?";
        } else if (low.contains("aide") || low.contains("help") || low.contains("?")) {
            reply = "Je peux vous aider à :\n\n📝 Résumer un article long\n✍️ Rédiger un post professionnel\n🔤 Corriger/reformuler un texte\n# Suggérer des hashtags\n💼 Donner des conseils carrière\n💬 Proposer une réponse à un commentaire\n\nUtilisez les boutons rapides ou tapez votre question !";
        } else if (low.contains("merci")) {
            reply = "Avec plaisir ! 😊 N'hésitez pas si vous avez d'autres questions.";
        } else {
            reply = "Bonne question ! En mode démo je ne peux pas répondre librement à tout, mais je gère parfaitement les actions rapides (résumer, rédiger, corriger, hashtags, carrière). Branchez une clé Gemini dans `application.properties` pour activer la conversation libre. 🚀";
        }
        return AiAnswerResponse.builder().mode("chat").text(reply).build();
    }
}
