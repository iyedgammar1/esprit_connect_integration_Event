package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.dto.MapLocationClusterResponse;
import com.esprit.connect.monitoring.dto.MentorMapItemResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MentorLocationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class MentorLocationServiceImpl implements MentorLocationService {
    private static final double DEFAULT_LATITUDE = 36.8065;
    private static final double DEFAULT_LONGITUDE = 10.1815;
    private static final double DEFAULT_RADIUS_KM = 50.0;

    private final AppUserRepository appUserRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CurrentUserService currentUserService;

    public MentorLocationServiceImpl(AppUserRepository appUserRepository,
                                     MentorProfileRepository mentorProfileRepository,
                                     CurrentUserService currentUserService) {
        this.appUserRepository = appUserRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Override
    public List<MapLocationClusterResponse> findMapClusters(Double latitude, Double longitude, Double radiusKm) {
        AppUser current = currentUserService.getCurrentUser();
        double centerLat = latitude != null ? latitude : resolveLatitude(current);
        double centerLng = longitude != null ? longitude : resolveLongitude(current);
        double radius = radiusKm != null && radiusKm > 0 ? radiusKm : DEFAULT_RADIUS_KM;
        Map<Long, MentorProfile> profilesByUserId = profileByUserId();

        Map<String, List<AppUser>> grouped = new LinkedHashMap<>();
        for (AppUser user : appUserRepository.findAll()) {
            Double userLat = user.getLocationLatitude();
            Double userLng = user.getLocationLongitude();
            if (userLat == null || userLng == null) {
                continue;
            }
            double distance = distanceKm(centerLat, centerLng, userLat, userLng);
            if (distance > radius) {
                continue;
            }
            grouped.computeIfAbsent(clusterKey(userLat, userLng), key -> new ArrayList<>()).add(user);
        }

        return grouped.values().stream()
                .map(users -> toCluster(users, profilesByUserId))
                .sorted(Comparator.comparing(MapLocationClusterResponse::mentorCount).reversed()
                        .thenComparing(MapLocationClusterResponse::locationLabel, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Override
    public List<MentorMapItemResponse> findMentorsNear(Double latitude, Double longitude, Double radiusKm) {
        if (latitude == null || longitude == null) {
            return List.of();
        }
        double radius = radiusKm != null && radiusKm > 0 ? radiusKm : 5.0;
        Map<Long, MentorProfile> profilesByUserId = profileByUserId();

        return appUserRepository.findAll().stream()
                .filter(user -> user.getLocationLatitude() != null && user.getLocationLongitude() != null)
                .filter(user -> distanceKm(latitude, longitude, user.getLocationLatitude(), user.getLocationLongitude()) <= radius)
                .sorted(Comparator.comparing(AppUser::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(user -> {
                    MentorProfile profile = profilesByUserId.get(user.getId());
                    return toMapItem(user, profile);
                })
                .toList();
    }

    private MapLocationClusterResponse toCluster(List<AppUser> users, Map<Long, MentorProfile> profilesByUserId) {
        AppUser first = users.get(0);
        List<MentorMapItemResponse> mentors = users.stream()
                .sorted(Comparator.comparing(AppUser::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(user -> toMapItem(user, profilesByUserId.get(user.getId())))
                .toList();

        return new MapLocationClusterResponse(
                clusterKey(first.getLocationLatitude(), first.getLocationLongitude()),
                resolveLabel(first),
                resolveAddress(first),
                first.getLocationCity(),
                first.getLocationCountry(),
                first.getLocationLatitude(),
                first.getLocationLongitude(),
                mentors.size(),
                mentors
        );
    }

    private MentorMapItemResponse toMapItem(AppUser user, MentorProfile profile) {
        return new MentorMapItemResponse(
                profile != null ? profile.getId() : null,
                user.getId(),
                user.getFullName(),
                user.getAvatarUrl(),
                profile != null && profile.getCompany() != null ? profile.getCompany().getName() : null,
                profile != null ? profile.getJobTitle() : null,
                profile != null ? profile.getMatchPercentage() : null
        );
    }

    private String clusterKey(Double latitude, Double longitude) {
        return String.format(Locale.US, "%.3f:%.3f", latitude, longitude);
    }

    private String resolveLabel(AppUser user) {
        if (StringUtils.hasText(user.getLocationLabel())) {
            return user.getLocationLabel().trim();
        }
        if (StringUtils.hasText(user.getLocationCity())) {
            return user.getLocationCity().trim();
        }
        return "Location";
    }

    private String resolveAddress(AppUser user) {
        if (StringUtils.hasText(user.getLocationAddress())) {
            return user.getLocationAddress().trim();
        }
        return Stream.of(user.getLocationCity(), user.getLocationCountry())
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + ", " + right)
                .orElse("Adresse non renseignee");
    }

    private double resolveLatitude(AppUser current) {
        return current.getLocationLatitude() != null ? current.getLocationLatitude() : DEFAULT_LATITUDE;
    }

    private double resolveLongitude(AppUser current) {
        return current.getLocationLongitude() != null ? current.getLocationLongitude() : DEFAULT_LONGITUDE;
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

    private Map<Long, MentorProfile> profileByUserId() {
        Map<Long, MentorProfile> map = new HashMap<>();
        for (MentorProfile profile : mentorProfileRepository.findAll()) {
            map.put(profile.getUser().getId(), profile);
        }
        return map;
    }
}
