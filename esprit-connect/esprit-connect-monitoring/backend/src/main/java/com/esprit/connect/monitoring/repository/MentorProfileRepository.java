package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.MentorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface MentorProfileRepository extends JpaRepository<MentorProfile, Long> {
    boolean existsByUserId(Long userId);
    Optional<MentorProfile> findByUserId(Long userId);
    boolean existsByCompanyId(Long companyId);
    boolean existsByIndustryId(Long industryId);
    boolean existsByJobFunctionId(Long jobFunctionId);
    List<MentorProfile> findTop5ByAvailableTrueOrderByMatchPercentageDesc();
    List<MentorProfile> findByUserLocationCityIgnoreCaseAndUserLocationCountryIgnoreCase(String locationCity, String locationCountry);
    List<MentorProfile> findByUserLocationCityIgnoreCase(String locationCity);
    List<MentorProfile> findByUserLocationCountryIgnoreCase(String locationCountry);

    List<MentorProfile> findByAvailableTrueAndUser_LocationLatitudeIsNotNullAndUser_LocationLongitudeIsNotNull();

    @Query("""
            SELECT mp FROM MentorProfile mp
            WHERE mp.available = true
            AND (
                (mp.user.locationLatitude IS NOT NULL AND mp.user.locationLongitude IS NOT NULL)
                OR (mp.latitude IS NOT NULL AND mp.longitude IS NOT NULL)
            )
            """)
    List<MentorProfile> findAvailableWithCoordinates();
}
