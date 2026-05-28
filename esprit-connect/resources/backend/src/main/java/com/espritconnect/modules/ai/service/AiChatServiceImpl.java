package com.espritconnect.modules.ai.service;

import com.espritconnect.modules.ai.dto.AiChatRequest;
import com.espritconnect.modules.ai.dto.AiChatResponse;
import com.espritconnect.modules.ai.dto.AiMessage;
import com.espritconnect.modules.resource.entity.ResourcePublication;
import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
import com.espritconnect.modules.resource.repository.ResourcePublicationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Chatbot conseiller PFE — répond aux étudiants en se basant sur les
 * dossiers de ressources approuvés (PFE Books, etc.) et leurs fichiers.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiChatServiceImpl implements AiChatService {

    private final ResourcePublicationRepository resourceRepository;
    private final ObjectMapper json = new ObjectMapper();

    @Value("${app.ai.groq.api-key:}")
    private String apiKey;

    @Value("${app.ai.groq.base-url}")
    private String baseUrl;

    @Value("${app.ai.groq.model}")
    private String model;

    @Value("${app.ai.groq.timeout-seconds:30}")
    private int timeoutSeconds;

    @Override
    public AiChatResponse chat(AiChatRequest request) {
        // 1. Build catalogue context : approved root folders + their children file titles
        CatalogueContext ctx = buildCatalogue();

        // 2. If no API key configured → return a helpful demo response
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("Groq API key not configured — returning demo response.");
            return AiChatResponse.builder()
                    .reply(buildDemoReply(request.getMessage(), ctx))
                    .sources(ctx.allTitles)
                    .demoMode(true)
                    .build();
        }

        // 3. Build the prompt
        String systemPrompt = """
                You are "PFE Advisor", an AI assistant for the Esprit Connect platform.
                Your role is to help engineering students choose a company / topic for their
                PFE (Projet de Fin d'Études) based on the catalogue of past PFE Books and
                other resources available on the platform.

                Always answer in the user's language (French or English).
                Be concise, structured (use bullet points), and friendly.
                When you recommend companies, list them WITH the matching folder/file name
                from the catalogue so the student can find them on the platform.
                If the catalogue is empty or no match exists, say so honestly.

                ---- AVAILABLE RESOURCES ----
                %s
                ---- END OF RESOURCES ----
                """.formatted(ctx.asText);

        // 4. Build the messages array (system + history + new user message)
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        if (request.getHistory() != null) {
            for (AiMessage m : request.getHistory()) {
                if (m.getRole() == null || m.getContent() == null) continue;
                messages.add(Map.of("role", m.getRole(), "content", m.getContent()));
            }
        }
        messages.add(Map.of("role", "user", "content", request.getMessage()));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("messages", messages);
        body.put("temperature", 0.4);
        body.put("max_tokens", 800);

        // 5. Call Groq
        try {
            RestClient client = RestClient.builder()
                    .baseUrl(baseUrl)
                    .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .requestFactory(new org.springframework.http.client.SimpleClientHttpRequestFactory() {{
                        setConnectTimeout((int) Duration.ofSeconds(timeoutSeconds).toMillis());
                        setReadTimeout((int) Duration.ofSeconds(timeoutSeconds).toMillis());
                    }})
                    .build();

            String raw = client.post()
                    .uri("/chat/completions")
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = json.readTree(raw);
            String reply = root.path("choices").path(0).path("message").path("content").asText("");
            if (reply.isBlank()) {
                reply = "Désolé, je n'ai pas pu générer de réponse. Réessaie avec une question plus précise.";
            }

            return AiChatResponse.builder()
                    .reply(reply.trim())
                    .sources(ctx.allTitles)
                    .demoMode(false)
                    .build();

        } catch (Exception e) {
            log.error("Groq call failed", e);
            return AiChatResponse.builder()
                    .reply("⚠️ The AI advisor is unavailable right now (" + e.getClass().getSimpleName()
                            + "). Here is the raw catalogue you can browse:\n\n" + ctx.asText)
                    .sources(ctx.allTitles)
                    .demoMode(true)
                    .build();
        }
    }

    // ───────────────────────────────────────────────────────────────────────

    private CatalogueContext buildCatalogue() {
        // All approved root folders (up to 60), then their approved children (up to 30 each)
        List<ResourcePublication> folders = resourceRepository
                .findByParentIdIsNullAndStatusOrderByCreatedAtDesc(
                        ResourceStatus.APPROVED, PageRequest.of(0, 60))
                .getContent();

        StringBuilder sb = new StringBuilder();
        List<String> allTitles = new ArrayList<>();

        if (folders.isEmpty()) {
            sb.append("(empty catalogue — no approved folders yet)");
        }

        for (ResourcePublication folder : folders) {
            sb.append("📁 ").append(folder.getTitle());
            if (folder.getDescription() != null && !folder.getDescription().isBlank()) {
                sb.append(" — ").append(truncate(folder.getDescription(), 120));
            }
            sb.append('\n');
            allTitles.add(folder.getTitle());

            List<ResourcePublication> children = resourceRepository
                    .findByParentIdAndStatusOrderByCreatedAtDesc(
                            folder.getId(), ResourceStatus.APPROVED, PageRequest.of(0, 30))
                    .getContent();

            for (ResourcePublication child : children) {
                sb.append("   📄 ").append(child.getTitle());
                if (child.getDescription() != null && !child.getDescription().isBlank()) {
                    sb.append(" (").append(truncate(child.getDescription(), 80)).append(")");
                }
                sb.append('\n');
                allTitles.add(child.getTitle());
            }
            sb.append('\n');
        }
        return new CatalogueContext(sb.toString(), allTitles);
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max - 1) + "…" : s;
    }

    private String buildDemoReply(String userMessage, CatalogueContext ctx) {
        return """
                💡 The AI advisor is running in **demo mode** (no Groq API key configured).

                Configure a free key in `application.properties`:
                ```
                app.ai.groq.api-key=YOUR_KEY_HERE
                ```
                Get one for free at: https://console.groq.com/keys

                ---

                For your question — "%s" — here is the raw catalogue I would have searched:

                %s
                """.formatted(userMessage, ctx.asText);
    }

    private record CatalogueContext(String asText, List<String> allTitles) {}
}
