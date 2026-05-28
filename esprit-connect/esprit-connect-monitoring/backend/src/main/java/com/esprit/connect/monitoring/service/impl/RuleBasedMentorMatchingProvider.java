package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.AiMentorMatchResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.MentoringSettings;
import com.esprit.connect.monitoring.enums.MentorMatchingMode;
import com.esprit.connect.monitoring.service.MentorMatchingProvider;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.text.Normalizer;
import java.util.*;
import java.util.stream.Collectors;

@Component
public class RuleBasedMentorMatchingProvider implements MentorMatchingProvider {
    private static final int TOTAL_RULE_WEIGHT = 90; // Languages are reserved for a future profile module.

    @Override
    public MentorMatchingMode mode() {
        return MentorMatchingMode.RULE_BASED;
    }

    @Override
    public List<AiMentorMatchResponse> getMatches(AppUser currentUser,
                                                  MentorProfile currentProfile,
                                                  MentoringSettings currentSettings,
                                                  List<MentorProfile> mentors,
                                                  Map<Long, MentoringSettings> settingsByUserId,
                                                  int limit) {
        return mentors.stream()
                .map(mentor -> calculateAiMentorMatch(
                        currentUser,
                        currentProfile,
                        currentSettings,
                        mentor,
                        settingsByUserId.get(mentor.getUser().getId())
                ))
                .sorted(Comparator.comparingInt(AiMentorMatchResponse::matchScore).reversed()
                        .thenComparing(AiMentorMatchResponse::mentorName))
                .limit(limit)
                .toList();
    }

    public AiMentorMatchResponse calculateAiMentorMatch(AppUser currentUser,
                                                        MentorProfile currentProfile,
                                                        MentoringSettings currentSettings,
                                                        MentorProfile mentor,
                                                        MentoringSettings mentorSettings) {
        MatchAccumulator match = new MatchAccumulator();

        addExactCatalogMatch(match, "industry", 15,
                currentProfile == null ? null : currentProfile.getIndustry(),
                mentor.getIndustry(),
                "Same industry: " + nameOf(mentor.getIndustry()));

        addExactCatalogMatch(match, "companyName", 10,
                currentProfile == null ? null : currentProfile.getCompany(),
                mentor.getCompany(),
                "Same company: " + nameOf(mentor.getCompany()));

        addTextSimilarity(match, "jobTitle", 10,
                currentProfile == null ? null : currentProfile.getJobTitle(),
                mentor.getJobTitle(),
                "Related job title: " + mentor.getJobTitle());

        addExactCatalogMatch(match, "jobFunction", 15,
                currentProfile == null ? null : currentProfile.getJobFunction(),
                mentor.getJobFunction(),
                "Same job function: " + nameOf(mentor.getJobFunction()));

        addLocationMatch(match, currentUser, currentProfile, mentor);
        addSkillsMatch(match, currentProfile, mentor);
        addMentoringGoalsMatch(match, currentSettings, mentorSettings);

        if (mentor.isAvailable()) {
            match.add(5, "availability", "Available for mentoring");
        }

        int score = Math.min(100, Math.round((match.points * 100f) / TOTAL_RULE_WEIGHT));
        List<String> reasons = match.reasons.isEmpty()
                ? List.of("Available mentor profile")
                : match.reasons.stream().limit(4).toList();

        return new AiMentorMatchResponse(
                mentor.getId(),
                mentor.getUser().getId(),
                mentor.getUser().getFullName(),
                mentor.getJobTitle(),
                nameOf(mentor.getCompany()),
                locationOf(mentor),
                mentor.getUser().getAvatarUrl(),
                score,
                reasons,
                List.copyOf(match.criteria)
        );
    }

    private void addExactCatalogMatch(MatchAccumulator match, String criterion, int weight, Object current, Object mentor, String reason) {
        Long currentId = catalogId(current);
        Long mentorId = catalogId(mentor);
        if (currentId != null && currentId.equals(mentorId)) {
            match.add(weight, criterion, reason);
        }
    }

    private void addTextSimilarity(MatchAccumulator match, String criterion, int weight, String current, String mentor, String reason) {
        if (!StringUtils.hasText(current) || !StringUtils.hasText(mentor)) {
            return;
        }
        double similarity = textSimilarity(current, mentor);
        if (similarity <= 0) {
            return;
        }
        match.add(Math.max(1, (int) Math.round(weight * similarity)), criterion, reason);
    }

    private void addLocationMatch(MatchAccumulator match, AppUser currentUser, MentorProfile currentProfile, MentorProfile mentor) {
        String currentCity = firstText(currentUser.getLocationCity(), locationCity(currentProfile == null ? null : currentProfile.getAddress()));
        String currentCountry = firstText(currentUser.getLocationCountry(), locationCountry(currentProfile == null ? null : currentProfile.getAddress()));
        String mentorCity = firstText(mentor.getUser().getLocationCity(), locationCity(mentor.getAddress()));
        String mentorCountry = firstText(mentor.getUser().getLocationCountry(), locationCountry(mentor.getAddress()));

        if (sameText(currentCity, mentorCity)) {
            match.add(10, "location", "Located near you: " + mentorCity);
            return;
        }
        if (sameText(currentCountry, mentorCountry)) {
            match.add(6, "location", "Same country: " + mentorCountry);
            return;
        }
        Double currentLat = firstNumber(currentUser.getLocationLatitude(), currentProfile == null ? null : currentProfile.getLatitude());
        Double currentLng = firstNumber(currentUser.getLocationLongitude(), currentProfile == null ? null : currentProfile.getLongitude());
        Double mentorLat = firstNumber(mentor.getUser().getLocationLatitude(), mentor.getLatitude());
        Double mentorLng = firstNumber(mentor.getUser().getLocationLongitude(), mentor.getLongitude());
        if (currentLat != null && currentLng != null && mentorLat != null && mentorLng != null && distanceKm(currentLat, currentLng, mentorLat, mentorLng) <= 50) {
            match.add(10, "location", "Located within 50 km");
        }
    }

    private void addSkillsMatch(MatchAccumulator match, MentorProfile currentProfile, MentorProfile mentor) {
        if (currentProfile == null) {
            return;
        }
        Set<String> currentSkills = normalizeSet(currentProfile.getSkills());
        Set<String> mentorSkills = normalizeSet(mentor.getSkills());
        Set<String> intersection = intersection(currentSkills, mentorSkills);
        if (intersection.isEmpty()) {
            return;
        }
        double ratio = (double) intersection.size() / Math.max(1, currentSkills.size());
        String shared = intersection.stream().limit(3).collect(Collectors.joining(", "));
        match.add(Math.max(1, (int) Math.round(15 * Math.min(1, ratio))), "skills", "Shared skills: " + shared);
    }

    private void addMentoringGoalsMatch(MatchAccumulator match, MentoringSettings currentSettings, MentoringSettings mentorSettings) {
        if (currentSettings == null || mentorSettings == null) {
            return;
        }
        Set<String> currentGoals = normalizeEnumSet(currentSettings.getSeekMentoringGoals());
        Set<String> mentorGoals = normalizeEnumSet(mentorSettings.getOfferMentoringGoals());
        Set<String> goalIntersection = intersection(currentGoals, mentorGoals);
        Set<String> currentHelp = normalizeEnumSet(currentSettings.getSeekHelpOptions());
        Set<String> mentorHelp = normalizeEnumSet(mentorSettings.getOfferHelpOptions());
        Set<String> helpIntersection = intersection(currentHelp, mentorHelp);

        int matches = goalIntersection.size() + helpIntersection.size();
        if (matches <= 0) {
            return;
        }
        int possible = Math.max(1, currentGoals.size() + currentHelp.size());
        int points = Math.max(1, (int) Math.round(10 * Math.min(1d, (double) matches / possible)));
        String label = !goalIntersection.isEmpty()
                ? humanize(goalIntersection.iterator().next())
                : humanize(helpIntersection.iterator().next());
        match.add(points, "mentoringGoals", "Matches your mentoring goal: " + label);
    }

    private Long catalogId(Object value) {
        if (value instanceof com.esprit.connect.monitoring.entity.Company company) {
            return company.getId();
        }
        if (value instanceof com.esprit.connect.monitoring.entity.Industry industry) {
            return industry.getId();
        }
        if (value instanceof com.esprit.connect.monitoring.entity.JobFunction jobFunction) {
            return jobFunction.getId();
        }
        return null;
    }

    private String nameOf(Object value) {
        if (value instanceof com.esprit.connect.monitoring.entity.Company company) {
            return company.getName();
        }
        if (value instanceof com.esprit.connect.monitoring.entity.Industry industry) {
            return industry.getName();
        }
        if (value instanceof com.esprit.connect.monitoring.entity.JobFunction jobFunction) {
            return jobFunction.getName();
        }
        return "";
    }

    private String locationOf(MentorProfile mentor) {
        return firstText(
                join(", ", mentor.getUser().getLocationCity(), mentor.getUser().getLocationCountry()),
                mentor.getAddress()
        );
    }

    private double textSimilarity(String left, String right) {
        String normalizedLeft = normalize(left);
        String normalizedRight = normalize(right);
        if (normalizedLeft.equals(normalizedRight)) {
            return 1d;
        }
        Set<String> leftTokens = tokenSet(normalizedLeft);
        Set<String> rightTokens = tokenSet(normalizedRight);
        Set<String> shared = intersection(leftTokens, rightTokens);
        return shared.isEmpty() ? 0d : (double) shared.size() / Math.max(leftTokens.size(), rightTokens.size());
    }

    private Set<String> tokenSet(String value) {
        return Arrays.stream(value.split("[^a-z0-9]+"))
                .filter(StringUtils::hasText)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<String> normalizeSet(Collection<String> values) {
        if (values == null) {
            return Set.of();
        }
        return values.stream()
                .map(this::normalize)
                .filter(StringUtils::hasText)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<String> normalizeEnumSet(Collection<? extends Enum<?>> values) {
        if (values == null) {
            return Set.of();
        }
        return values.stream()
                .map(Enum::name)
                .map(this::normalize)
                .filter(StringUtils::hasText)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<String> intersection(Set<String> left, Set<String> right) {
        Set<String> result = new LinkedHashSet<>(left);
        result.retainAll(right);
        return result;
    }

    private boolean sameText(String left, String right) {
        return StringUtils.hasText(left) && StringUtils.hasText(right) && normalize(left).equals(normalize(right));
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }
        String withoutAccents = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return withoutAccents.trim().toLowerCase(Locale.ROOT);
    }

    private String firstText(String first, String second) {
        return StringUtils.hasText(first) ? first.trim() : (StringUtils.hasText(second) ? second.trim() : "");
    }

    private Double firstNumber(Double first, Double second) {
        return first != null ? first : second;
    }

    private String join(String separator, String... values) {
        return Arrays.stream(values)
                .filter(StringUtils::hasText)
                .map(String::trim)
                .collect(Collectors.joining(separator));
    }

    private String locationCity(String address) {
        if (!StringUtils.hasText(address)) {
            return "";
        }
        return address.split(",")[0].trim();
    }

    private String locationCountry(String address) {
        if (!StringUtils.hasText(address) || !address.contains(",")) {
            return "";
        }
        String[] parts = address.split(",");
        return parts[parts.length - 1].trim();
    }

    private double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double earthRadius = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return earthRadius * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }

    private String humanize(String value) {
        return value.replace('_', ' ');
    }

    private static class MatchAccumulator {
        private int points;
        private final LinkedHashSet<String> reasons = new LinkedHashSet<>();
        private final LinkedHashSet<String> criteria = new LinkedHashSet<>();

        private void add(int points, String criterion, String reason) {
            this.points += points;
            this.criteria.add(criterion);
            if (StringUtils.hasText(reason)) {
                this.reasons.add(reason);
            }
        }
    }
}
