package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.MentorProfileRequest;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;
import com.esprit.connect.monitoring.entity.*;
import com.esprit.connect.monitoring.mapper.MentorProfileMapper;
import com.esprit.connect.monitoring.repository.*;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MentorProfileService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class MentorProfileServiceImpl implements MentorProfileService {
    private final MentorProfileRepository mentorProfileRepository;
    private final AppUserRepository appUserRepository;
    private final CompanyRepository companyRepository;
    private final IndustryRepository industryRepository;
    private final JobFunctionRepository jobFunctionRepository;
    private final MentorProfileMapper mentorProfileMapper;
    private final CurrentUserService currentUserService;

    public MentorProfileServiceImpl(MentorProfileRepository mentorProfileRepository,
                                    AppUserRepository appUserRepository,
                                    CompanyRepository companyRepository,
                                    IndustryRepository industryRepository,
                                    JobFunctionRepository jobFunctionRepository,
                                    MentorProfileMapper mentorProfileMapper,
                                    CurrentUserService currentUserService) {
        this.mentorProfileRepository = mentorProfileRepository;
        this.appUserRepository = appUserRepository;
        this.companyRepository = companyRepository;
        this.industryRepository = industryRepository;
        this.jobFunctionRepository = jobFunctionRepository;
        this.mentorProfileMapper = mentorProfileMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorProfileResponse> findAll() {
        return mentorProfileRepository.findAll().stream()
                .sorted(Comparator.comparing(p -> p.getUser().getFullName()))
                .map(mentorProfileMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorProfileResponse> findSuggested() {
        AppUser current = currentUserService.getCurrentUser();
        MentorProfile currentProfile = mentorProfileRepository.findByUserId(current.getId()).orElse(null);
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
    @Transactional(readOnly = true)
    public List<MentorProfileResponse> findInCurrentUserLocation() {
        AppUser current = currentUserService.getCurrentUser();
        List<MentorProfile> profiles;

        if (current.getLocationLatitude() != null && current.getLocationLongitude() != null) {
            double radiusKm = 50.0;
            profiles = mentorProfileRepository.findByAvailableTrueAndUser_LocationLatitudeIsNotNullAndUser_LocationLongitudeIsNotNull().stream()
                    .filter(profile -> !profile.getUser().getId().equals(current.getId()))
                    .filter(profile -> distanceKm(
                            current.getLocationLatitude(),
                            current.getLocationLongitude(),
                            profile.getUser().getLocationLatitude(),
                            profile.getUser().getLocationLongitude()) <= radiusKm)
                    .toList();
        } else {
            String city = normalizeLocation(current.getLocationCity());
            String country = normalizeLocation(current.getLocationCountry());
            if (StringUtils.hasText(city) && StringUtils.hasText(country)) {
                profiles = mentorProfileRepository.findByUserLocationCityIgnoreCaseAndUserLocationCountryIgnoreCase(city, country);
            } else if (StringUtils.hasText(city)) {
                profiles = mentorProfileRepository.findByUserLocationCityIgnoreCase(city);
            } else if (StringUtils.hasText(country)) {
                profiles = mentorProfileRepository.findByUserLocationCountryIgnoreCase(country);
            } else {
                profiles = mentorProfileRepository.findAll();
            }
        }

        return profiles.stream()
                .filter(MentorProfile::isAvailable)
                .filter(profile -> !profile.getUser().getId().equals(current.getId()))
                .sorted(Comparator.comparing(p -> p.getUser().getFullName()))
                .map(mentorProfileMapper::toResponse)
                .toList();
    }

    private double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double earthRadius = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return earthRadius * c;
    }

    @Override
    @Transactional(readOnly = true)
    public MentorProfileResponse findMine() {
        AppUser current = currentUserService.getCurrentUser();
        return mentorProfileRepository.findByUserId(current.getId())
                .map(mentorProfileMapper::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Aucun profil mentor trouve pour l'utilisateur courant."));
    }

    @Override
    @Transactional(readOnly = true)
    public MentorProfileResponse findById(Long id) {
        return mentorProfileMapper.toResponse(getEntity(id));
    }

    @Override
    public MentorProfileResponse create(MentorProfileRequest request) {
        if (mentorProfileRepository.existsByUserId(request.userId())) {
            throw new BadRequestException("Cet utilisateur possede deja un profil mentor.");
        }
        AppUser current = currentUserService.getCurrentUser();
        MentorProfile profile = new MentorProfile();
        apply(profile, request, true);
        profile.setCreatedBy(current);
        profile.setUpdatedBy(current);
        return mentorProfileMapper.toResponse(mentorProfileRepository.save(profile));
    }

    @Override
    public MentorProfileResponse update(Long id, MentorProfileRequest request) {
        MentorProfile profile = getEntity(id);
        apply(profile, request, false);
        profile.setUpdatedBy(currentUserService.getCurrentUser());
        return mentorProfileMapper.toResponse(mentorProfileRepository.save(profile));
    }

    @Override
    public void delete(Long id) {
        MentorProfile profile = getEntity(id);
        mentorProfileRepository.delete(profile);
    }

    private void apply(MentorProfile profile, MentorProfileRequest request, boolean creation) {
        AppUser user = appUserRepository.findById(request.userId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable avec id " + request.userId()));
        if (!creation && !Objects.equals(profile.getUser().getId(), user.getId()) && mentorProfileRepository.existsByUserId(user.getId())) {
            throw new BadRequestException("Le nouvel utilisateur possede deja un profil mentor.");
        }
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new ResourceNotFoundException("Entreprise introuvable avec id " + request.companyId()));
        Industry industry = industryRepository.findById(request.industryId())
                .orElseThrow(() -> new ResourceNotFoundException("Industrie introuvable avec id " + request.industryId()));
        JobFunction jobFunction = jobFunctionRepository.findById(request.jobFunctionId())
                .orElseThrow(() -> new ResourceNotFoundException("Fonction introuvable avec id " + request.jobFunctionId()));

        profile.setUser(user);
        profile.setCompany(company);
        profile.setIndustry(industry);
        profile.setJobFunction(jobFunction);
        profile.setJobTitle(request.jobTitle().trim());
        profile.setBiography(request.biography());
        profile.setFieldOfStudy(request.fieldOfStudy());
        profile.setDegree(request.degree());
        profile.setGraduationYear(request.graduationYear());
        profile.setInstitutionProgram(request.institutionProgram());
        profile.setOtherEducationDegree(request.otherEducationDegree());
        profile.setOtherEducationGraduationYear(request.otherEducationGraduationYear());
        profile.setPhone(request.phone());
        profile.setAddress(request.address());
        profile.setLatitude(request.latitude());
        profile.setLongitude(request.longitude());
        profile.setAvailable(request.available() == null || request.available());
        profile.setMatchPercentage(request.matchPercentage() == null ? 0 : request.matchPercentage());
        profile.setSkills(cleanSkills(request.skills()));
    }

    private Set<String> cleanSkills(Set<String> skills) {
        if (skills == null) {
            return new LinkedHashSet<>();
        }
        return skills.stream()
                .filter(StringUtils::hasText)
                .map(String::trim)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private String normalizeLocation(String value) {
        return StringUtils.hasText(value) ? value.trim() : "";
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

    private MentorProfile getEntity(Long id) {
        return mentorProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + id));
    }
}
