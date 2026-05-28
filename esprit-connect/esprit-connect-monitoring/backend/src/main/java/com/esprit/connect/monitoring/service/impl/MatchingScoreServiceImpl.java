package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.MatchingScoreRequest;
import com.esprit.connect.monitoring.dto.MatchingScoreResponse;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MatchingScore;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.mapper.MatchingScoreMapper;
import com.esprit.connect.monitoring.mapper.MentorProfileMapper;
import com.esprit.connect.monitoring.repository.MatchingScoreRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MatchingScoreService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class MatchingScoreServiceImpl implements MatchingScoreService {
    private final MatchingScoreRepository matchingScoreRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CurrentUserService currentUserService;
    private final MatchingScoreMapper matchingScoreMapper;
    private final MentorProfileMapper mentorProfileMapper;

    public MatchingScoreServiceImpl(MatchingScoreRepository matchingScoreRepository,
                                    MentorProfileRepository mentorProfileRepository,
                                    CurrentUserService currentUserService,
                                    MatchingScoreMapper matchingScoreMapper,
                                    MentorProfileMapper mentorProfileMapper) {
        this.matchingScoreRepository = matchingScoreRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.currentUserService = currentUserService;
        this.matchingScoreMapper = matchingScoreMapper;
        this.mentorProfileMapper = mentorProfileMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MatchingScoreResponse> findMine() {
        AppUser current = currentUserService.getCurrentUser();
        return matchingScoreRepository.findByUserIdOrderByScoreDesc(current.getId()).stream()
                .map(matchingScoreMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorProfileResponse> findRecommendations() {
        AppUser current = currentUserService.getCurrentUser();
        MentorProfile currentProfile = mentorProfileRepository.findByUserId(current.getId()).orElse(null);
        List<MatchingScore> scores = matchingScoreRepository.findTop5ByUserIdAndRecommendedTrueOrderByScoreDesc(current.getId());
        if (!scores.isEmpty()) {
            return scores.stream()
                    .map(score -> mentorProfileMapper.toResponse(score.getMentorProfile(), calculateScore(current, currentProfile, score.getMentorProfile())))
                    .toList();
        }
        return mentorProfileRepository.findAll().stream()
                .filter(MentorProfile::isAvailable)
                .filter(profile -> !profile.getUser().getId().equals(current.getId()))
                .sorted(Comparator.comparing((MentorProfile profile) -> calculateScore(current, currentProfile, profile)).reversed()
                        .thenComparing(profile -> profile.getUser().getFullName()))
                .limit(5)
                .map(profile -> mentorProfileMapper.toResponse(profile, calculateScore(current, currentProfile, profile)))
                .toList();
    }

    @Override
    public MatchingScoreResponse upsert(MatchingScoreRequest request) {
        AppUser user = currentUserService.resolveUserOrCurrent(request.userId());
        MentorProfile mentorProfile = mentorProfileRepository.findById(request.mentorProfileId())
                .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + request.mentorProfileId()));
        MatchingScore score = matchingScoreRepository.findByUserIdAndMentorProfileId(user.getId(), mentorProfile.getId())
                .orElseGet(MatchingScore::new);
        score.setUser(user);
        score.setMentorProfile(mentorProfile);
        score.setScore(request.score());
        score.setRecommended(request.recommended() == null || request.recommended());
        score.setCalculatedAt(LocalDateTime.now());
        score.setReasons(cleanReasons(request.reasons()));
        score.setUpdatedBy(currentUserService.getCurrentUser());
        if (score.getId() == null) {
            score.setCreatedBy(currentUserService.getCurrentUser());
        }
        return matchingScoreMapper.toResponse(matchingScoreRepository.save(score));
    }

    @Override
    public void recalculateForCurrentUser() {
        AppUser current = currentUserService.getCurrentUser();
        MentorProfile currentProfile = mentorProfileRepository.findByUserId(current.getId()).orElse(null);
        AppUser audit = currentUserService.getCurrentUser();
        for (MentorProfile mentorProfile : mentorProfileRepository.findAll()) {
            MatchingScore score = matchingScoreRepository.findByUserIdAndMentorProfileId(current.getId(), mentorProfile.getId())
                    .orElseGet(MatchingScore::new);
            score.setUser(current);
            score.setMentorProfile(mentorProfile);
            score.setScore(calculateScore(current, currentProfile, mentorProfile));
            score.setRecommended(mentorProfile.isAvailable());
            score.setCalculatedAt(LocalDateTime.now());
            score.setReasons(defaultReasons(current, currentProfile, mentorProfile));
            score.setUpdatedBy(audit);
            if (score.getId() == null) {
                score.setCreatedBy(audit);
            }
            matchingScoreRepository.save(score);
        }
    }

    private int calculateScore(AppUser user, MentorProfile currentProfile, MentorProfile profile) {
        int score = 0;
        if (sameCatalog(currentProfile == null ? null : currentProfile.getIndustry(), profile.getIndustry())) {
            score += 20;
        }
        if (sameCatalog(currentProfile == null ? null : currentProfile.getCompany(), profile.getCompany())) {
            score += 20;
        }
        if (sameText(currentProfile == null ? null : currentProfile.getJobTitle(), profile.getJobTitle())) {
            score += 20;
        }
        if (sameCatalog(currentProfile == null ? null : currentProfile.getJobFunction(), profile.getJobFunction())) {
            score += 20;
        }
        if (sameLocation(user, currentProfile, profile)) {
            score += 20;
        }
        return score;
    }

    private Set<String> defaultReasons(AppUser user, MentorProfile currentProfile, MentorProfile profile) {
        LinkedHashSet<String> reasons = new LinkedHashSet<>();
        if (sameCatalog(currentProfile == null ? null : currentProfile.getIndustry(), profile.getIndustry())) {
            reasons.add("Same industry");
        }
        if (sameCatalog(currentProfile == null ? null : currentProfile.getCompany(), profile.getCompany())) {
            reasons.add("Same company");
        }
        if (sameText(currentProfile == null ? null : currentProfile.getJobTitle(), profile.getJobTitle())) {
            reasons.add("Same job title");
        }
        if (sameCatalog(currentProfile == null ? null : currentProfile.getJobFunction(), profile.getJobFunction())) {
            reasons.add("Same job function");
        }
        if (sameLocation(user, currentProfile, profile)) {
            reasons.add("Same location");
        }
        return reasons;
    }

    private boolean sameCatalog(Object left, Object right) {
        Long leftId = catalogId(left);
        Long rightId = catalogId(right);
        return leftId != null && leftId.equals(rightId);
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

    private boolean sameText(String left, String right) {
        return StringUtils.hasText(left) && StringUtils.hasText(right) && normalize(left).equals(normalize(right));
    }

    private boolean sameLocation(AppUser user, MentorProfile currentProfile, MentorProfile profile) {
        String currentCity = firstText(user.getLocationCity(), locationCity(currentProfile == null ? null : currentProfile.getAddress()));
        String currentCountry = firstText(user.getLocationCountry(), locationCountry(currentProfile == null ? null : currentProfile.getAddress()));
        String mentorCity = firstText(profile.getUser().getLocationCity(), locationCity(profile.getAddress()));
        String mentorCountry = firstText(profile.getUser().getLocationCountry(), locationCountry(profile.getAddress()));

        boolean sameCity = StringUtils.hasText(currentCity) && StringUtils.hasText(mentorCity) && normalize(currentCity).equals(normalize(mentorCity));
        boolean sameCountry = StringUtils.hasText(currentCountry) && StringUtils.hasText(mentorCountry) && normalize(currentCountry).equals(normalize(mentorCountry));
        return sameCity || sameCountry;
    }

    private String firstText(String first, String second) {
        return StringUtils.hasText(first) ? first : second;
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

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(java.util.Locale.ROOT);
    }

    private Set<String> cleanReasons(Set<String> reasons) {
        if (reasons == null) {
            return new LinkedHashSet<>();
        }
        return reasons.stream()
                .filter(StringUtils::hasText)
                .map(String::trim)
                .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
    }
}
