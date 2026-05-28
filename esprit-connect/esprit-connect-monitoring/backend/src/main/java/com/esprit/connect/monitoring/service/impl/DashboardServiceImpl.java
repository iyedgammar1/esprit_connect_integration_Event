package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.DashboardResponse;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;
import com.esprit.connect.monitoring.dto.StatsItemResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.enums.RequestStatus;
import com.esprit.connect.monitoring.mapper.MentorProfileMapper;
import com.esprit.connect.monitoring.repository.*;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.DashboardService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.util.StringUtils;

@Service
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {
    private final MentorProfileRepository mentorProfileRepository;
    private final CompanyRepository companyRepository;
    private final IndustryRepository industryRepository;
    private final JobFunctionRepository jobFunctionRepository;
    private final MentorshipRequestRepository mentorshipRequestRepository;
    private final MentorProfileMapper mentorProfileMapper;
    private final CurrentUserService currentUserService;

    public DashboardServiceImpl(MentorProfileRepository mentorProfileRepository,
                                CompanyRepository companyRepository,
                                IndustryRepository industryRepository,
                                JobFunctionRepository jobFunctionRepository,
                                MentorshipRequestRepository mentorshipRequestRepository,
                                MentorProfileMapper mentorProfileMapper,
                                CurrentUserService currentUserService) {
        this.mentorProfileRepository = mentorProfileRepository;
        this.companyRepository = companyRepository;
        this.industryRepository = industryRepository;
        this.jobFunctionRepository = jobFunctionRepository;
        this.mentorshipRequestRepository = mentorshipRequestRepository;
        this.mentorProfileMapper = mentorProfileMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    public DashboardResponse loadDashboard() {
        List<MentorProfile> profiles = mentorProfileRepository.findAll();
        AppUser current = currentUserService.getCurrentUser();
        MentorProfile currentProfile = mentorProfileRepository.findByUserId(current.getId()).orElse(null);
        List<MentorProfileResponse> suggested = profiles.stream()
                .filter(MentorProfile::isAvailable)
                .filter(profile -> !profile.getUser().getId().equals(current.getId()))
                .sorted(Comparator.comparing((MentorProfile profile) -> calculateScore(current, currentProfile, profile)).reversed()
                        .thenComparing(profile -> profile.getUser().getFullName()))
                .limit(5)
                .map(profile -> mentorProfileMapper.toResponse(profile, calculateScore(current, currentProfile, profile)))
                .toList();

        List<StatsItemResponse> companies = companyRepository.findAll().stream()
                .map(company -> new StatsItemResponse(company.getId(), company.getName(), profiles.stream().filter(p -> p.getCompany().getId().equals(company.getId()) && p.isAvailable()).count()))
                .sorted(Comparator.comparing(StatsItemResponse::count).reversed())
                .toList();

        List<StatsItemResponse> industries = industryRepository.findAll().stream()
                .map(industry -> new StatsItemResponse(industry.getId(), industry.getName(), profiles.stream().filter(p -> p.getIndustry().getId().equals(industry.getId()) && p.isAvailable()).count()))
                .sorted(Comparator.comparing(StatsItemResponse::count).reversed())
                .toList();

        List<StatsItemResponse> jobFunctions = jobFunctionRepository.findAll().stream()
                .map(jobFunction -> new StatsItemResponse(jobFunction.getId(), jobFunction.getName(), profiles.stream().filter(p -> p.getJobFunction().getId().equals(jobFunction.getId()) && p.isAvailable()).count()))
                .sorted(Comparator.comparing(StatsItemResponse::count).reversed())
                .toList();

        return new DashboardResponse(
                suggested,
                companies,
                industries,
                jobFunctions,
                mentorshipRequestRepository.countByStatus(RequestStatus.PENDING)
        );
    }

    private int calculateScore(AppUser user, MentorProfile currentProfile, MentorProfile profile) {
        int score = 0;
        if (sameId(currentProfile == null ? null : currentProfile.getIndustry().getId(), profile.getIndustry().getId())) {
            score += 20;
        }
        if (sameId(currentProfile == null ? null : currentProfile.getCompany().getId(), profile.getCompany().getId())) {
            score += 20;
        }
        if (sameText(currentProfile == null ? null : currentProfile.getJobTitle(), profile.getJobTitle())) {
            score += 20;
        }
        if (sameId(currentProfile == null ? null : currentProfile.getJobFunction().getId(), profile.getJobFunction().getId())) {
            score += 20;
        }
        if (sameLocation(user, currentProfile, profile)) {
            score += 20;
        }
        return score;
    }

    private boolean sameId(Long left, Long right) {
        return left != null && left.equals(right);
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
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
