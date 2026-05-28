package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.AiCoachRequest;
import com.esprit.connect.monitoring.dto.AiCoachResponse;
import com.esprit.connect.monitoring.dto.MessageModerationRequest;
import com.esprit.connect.monitoring.dto.MessageModerationResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.StudentAiAssistantService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class StudentAiAssistantServiceImpl implements StudentAiAssistantService {
    private static final List<String> THREAT_TERMS = List.of(
            "je vais te tuer", "te tuer", "frapper", "detruire", "menacer", "menace"
    );
    private static final List<String> HARASSMENT_TERMS = List.of(
            "idiot", "stupide", "nul", "nulle", "con", "connard", "imbecile", "degage"
    );
    private static final List<String> SPAM_TERMS = List.of(
            "clique ici", "argent facile", "gagnez de l argent", "offre limitee", "promo garantie"
    );
    private static final List<String> PRIVACY_TERMS = List.of(
            "mot de passe", "code pin", "cvv", "carte bancaire", "numero de carte", "rib"
    );

    private final CurrentUserService currentUserService;
    private final AppUserRepository appUserRepository;
    private final MentorProfileRepository mentorProfileRepository;

    public StudentAiAssistantServiceImpl(CurrentUserService currentUserService,
                                         AppUserRepository appUserRepository,
                                         MentorProfileRepository mentorProfileRepository) {
        this.currentUserService = currentUserService;
        this.appUserRepository = appUserRepository;
        this.mentorProfileRepository = mentorProfileRepository;
    }

    @Override
    public AiCoachResponse coach(AiCoachRequest request) {
        AppUser current = currentUserService.getCurrentUser();
        AppUser recipient = request.recipientId() == null
                ? null
                : appUserRepository.findById(request.recipientId()).orElse(null);
        MentorProfile mentorProfile = request.mentorProfileId() == null
                ? null
                : mentorProfileRepository.findById(request.mentorProfileId()).orElse(null);

        String context = textOr(request.context(), "DIRECT_MESSAGE").toUpperCase(Locale.ROOT);
        String recipientName = recipient == null ? "votre contact" : recipient.getFullName();
        String topic = textOr(request.topic(), topicFor(mentorProfile));
        String draft = textOr(request.draftMessage(), "");

        List<String> warnings = coachWarnings(draft);
        List<String> actionItems = actionItemsFor(context, topic);
        List<String> questions = questionsFor(context, recipientName, topic);
        String suggestedMessage = suggestedMessageFor(current, recipientName, topic, draft, context);
        String title = titleFor(context, recipientName);

        return new AiCoachResponse(title, suggestedMessage, actionItems, questions, warnings);
    }

    @Override
    public MessageModerationResponse moderate(MessageModerationRequest request) {
        String text = textOr(request.text(), "");
        String normalized = normalize(text);
        int score = 0;
        Set<String> categories = new LinkedHashSet<>();
        List<String> warnings = new ArrayList<>();

        if (containsAny(normalized, THREAT_TERMS)) {
            score += 80;
            categories.add("THREAT");
            warnings.add("Le message contient une formulation menacante ou agressive.");
        }
        if (containsAny(normalized, HARASSMENT_TERMS)) {
            score += 40;
            categories.add("HARASSMENT");
            warnings.add("Le ton peut etre percu comme insultant ou irrespectueux.");
        }
        if (containsAny(normalized, SPAM_TERMS) || linkCount(normalized) >= 3) {
            score += 35;
            categories.add("SPAM");
            warnings.add("Le message ressemble a une sollicitation ou a du spam.");
        }
        if (containsAny(normalized, PRIVACY_TERMS)) {
            score += 30;
            categories.add("SENSITIVE_DATA");
            warnings.add("Le message semble demander ou partager une information sensible.");
        }
        if (normalized.matches(".*\\b\\d{8,}\\b.*")) {
            score += 15;
            categories.add("PERSONAL_DATA");
            warnings.add("Le message contient une longue sequence de chiffres. Verifiez qu'il ne s'agit pas d'une donnee personnelle.");
        }
        if (isMostlyUppercase(text) && text.length() > 20) {
            score += 15;
            categories.add("AGGRESSIVE_TONE");
            warnings.add("Le message est majoritairement en majuscules et peut sembler agressif.");
        }
        if (text.chars().filter(ch -> ch == '!').count() >= 4) {
            score += 10;
            categories.add("AGGRESSIVE_TONE");
            warnings.add("Le nombre de points d'exclamation peut donner un ton brusque.");
        }

        score = Math.min(score, 100);
        String severity = score >= 70 ? "HIGH" : score >= 35 ? "MEDIUM" : score > 0 ? "LOW" : "NONE";
        boolean safeToSend = score == 0;
        if (warnings.isEmpty()) {
            warnings.add("Aucun risque sensible detecte.");
        }

        return new MessageModerationResponse(
                safeToSend,
                severity,
                score,
                List.copyOf(categories),
                warnings,
                suggestedRewrite(text, severity)
        );
    }

    private List<String> coachWarnings(String draft) {
        List<String> warnings = new ArrayList<>();
        if (!StringUtils.hasText(draft)) {
            warnings.add("Ajoutez un objectif precis pour obtenir une reponse plus personnalisee.");
            return warnings;
        }
        String normalized = normalize(draft);
        if (draft.length() < 30) {
            warnings.add("Le message est court. Ajoutez le contexte et le resultat attendu.");
        }
        if (!normalized.contains("bonjour") && !normalized.contains("salut")) {
            warnings.add("Un salut professionnel rendra le message plus naturel.");
        }
        if (!draft.contains("?")) {
            warnings.add("Ajoutez une question claire pour faciliter la reponse du mentor.");
        }
        return warnings;
    }

    private List<String> actionItemsFor(String context, String topic) {
        List<String> items = new ArrayList<>();
        items.add("Preciser l'objectif en une phrase.");
        items.add("Donner un contexte court: niveau, projet ou besoin actuel.");
        if ("VIDEO_CALL".equals(context)) {
            items.add("Preparer 3 questions avant l'appel.");
            items.add("Terminer par une action concrete a realiser apres l'appel.");
        } else if ("PROFILE".equals(context)) {
            items.add("Mettre en avant les competences liees a " + topic + ".");
            items.add("Ajouter une preuve: projet, stage, certificat ou lien portfolio.");
        } else {
            items.add("Proposer deux disponibilites ou une prochaine etape.");
        }
        return items;
    }

    private List<String> questionsFor(String context, String recipientName, String topic) {
        if ("VIDEO_CALL".equals(context)) {
            return List.of(
                    "Quel objectif voulez-vous atteindre a la fin de l'appel avec " + recipientName + " ?",
                    "Quelles competences ou experiences voulez-vous faire valider ?",
                    "Quelle prochaine action pourriez-vous demander au mentor ?"
            );
        }
        if ("PROFILE".equals(context)) {
            return List.of(
                    "Votre profil explique-t-il clairement votre objectif professionnel ?",
                    "Avez-vous un projet concret qui prouve votre niveau en " + topic + " ?",
                    "Votre message donne-t-il envie a un mentor de vous repondre ?"
            );
        }
        return List.of(
                "Quelle aide precise attendez-vous de " + recipientName + " ?",
                "Pouvez-vous resumer votre besoin en moins de deux phrases ?",
                "Quelle disponibilite pouvez-vous proposer pour continuer l'echange ?"
        );
    }

    private String suggestedMessageFor(AppUser current, String recipientName, String topic, String draft, String context) {
        if (StringUtils.hasText(draft)) {
            return "Bonjour " + recipientName + ",\n\n"
                    + polishDraft(draft)
                    + "\n\nMerci d'avance pour votre retour.\n"
                    + current.getFullName();
        }
        if ("VIDEO_CALL".equals(context)) {
            return "Bonjour " + recipientName + ",\n\n"
                    + "Je souhaiterais organiser un court appel pour echanger sur " + topic + ". "
                    + "Mon objectif est de mieux comprendre les priorites a travailler et de repartir avec une prochaine action concrete.\n\n"
                    + "Seriez-vous disponible cette semaine pour un appel de 15 minutes ?\n\n"
                    + "Merci,\n" + current.getFullName();
        }
        return "Bonjour " + recipientName + ",\n\n"
                + "Je souhaiterais avoir votre avis sur " + topic + ". "
                + "Je peux partager un peu de contexte et vous poser quelques questions precises pour avancer efficacement.\n\n"
                + "Seriez-vous disponible pour m'orienter ?\n\n"
                + "Merci,\n" + current.getFullName();
    }

    private String polishDraft(String draft) {
        String clean = draft.trim().replaceAll("\\s+", " ");
        if (clean.endsWith(".") || clean.endsWith("?") || clean.endsWith("!")) {
            return clean;
        }
        return clean + ".";
    }

    private String titleFor(String context, String recipientName) {
        if ("VIDEO_CALL".equals(context)) {
            return "Preparation d'appel avec " + recipientName;
        }
        if ("PROFILE".equals(context)) {
            return "Coach IA pour ameliorer votre profil";
        }
        return "Coach IA pour votre message";
    }

    private String topicFor(MentorProfile profile) {
        if (profile == null) {
            return "votre parcours et vos objectifs";
        }
        if (StringUtils.hasText(profile.getJobTitle())) {
            return profile.getJobTitle();
        }
        return profile.getJobFunction() == null ? "votre parcours" : profile.getJobFunction().getName();
    }

    private String suggestedRewrite(String text, String severity) {
        if ("NONE".equals(severity)) {
            return text;
        }
        return "Bonjour, je souhaite clarifier mon besoin de maniere respectueuse et professionnelle. "
                + "Pouvez-vous m'aider a avancer sur ce sujet et me proposer la prochaine etape ?";
    }

    private boolean containsAny(String text, List<String> terms) {
        return terms.stream().anyMatch(text::contains);
    }

    private int linkCount(String text) {
        int count = 0;
        int index = text.indexOf("http");
        while (index >= 0) {
            count += 1;
            index = text.indexOf("http", index + 4);
        }
        return count;
    }

    private boolean isMostlyUppercase(String text) {
        long letters = text.chars().filter(Character::isLetter).count();
        if (letters == 0) {
            return false;
        }
        long uppercase = text.chars().filter(Character::isUpperCase).count();
        return uppercase * 100 / letters >= 70;
    }

    private String normalize(String value) {
        String normalized = Normalizer.normalize(textOr(value, ""), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return normalized.toLowerCase(Locale.ROOT);
    }

    private String textOr(String value, String fallback) {
        return StringUtils.hasText(value) ? value.trim() : fallback;
    }
}
