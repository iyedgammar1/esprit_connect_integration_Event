package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.MentorProfileResponse;
import com.esprit.connect.monitoring.entity.MentorProfile;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;

@Component
public class MentorProfileMapper {
    private final AppUserMapper appUserMapper;
    private final CatalogMapper catalogMapper;

    public MentorProfileMapper(AppUserMapper appUserMapper, CatalogMapper catalogMapper) {
        this.appUserMapper = appUserMapper;
        this.catalogMapper = catalogMapper;
    }

    public MentorProfileResponse toResponse(MentorProfile profile) {
        return toResponse(profile, profile == null ? null : profile.getMatchPercentage());
    }

    public MentorProfileResponse toResponse(MentorProfile profile, Integer matchPercentage) {
        if (profile == null) {
            return null;
        }
        return new MentorProfileResponse(
                profile.getId(),
                appUserMapper.toSummary(profile.getUser()),
                catalogMapper.toReference(profile.getCompany()),
                catalogMapper.toReference(profile.getIndustry()),
                catalogMapper.toReference(profile.getJobFunction()),
                profile.getJobTitle(),
                profile.getBiography(),
                profile.getFieldOfStudy(),
                profile.getDegree(),
                profile.getGraduationYear(),
                profile.getInstitutionProgram(),
                profile.getOtherEducationDegree(),
                profile.getOtherEducationGraduationYear(),
                profile.getPhone(),
                profile.getAddress(),
                profile.getLatitude(),
                profile.getLongitude(),
                profile.isAvailable(),
                matchPercentage,
                profile.getSkills() == null ? new LinkedHashSet<>() : new LinkedHashSet<>(profile.getSkills()),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
}
