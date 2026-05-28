package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.*;
import com.esprit.connect.monitoring.entity.Company;
import com.esprit.connect.monitoring.entity.Industry;
import com.esprit.connect.monitoring.entity.JobFunction;
import org.springframework.stereotype.Component;

@Component
public class CatalogMapper {
    public CompanyResponse toResponse(Company company) {
        return new CompanyResponse(
                company.getId(),
                company.getName(),
                company.getDescription(),
                company.getLogoUrl(),
                company.getMentorProfiles() == null ? 0 : company.getMentorProfiles().size(),
                company.getCreatedAt(),
                company.getUpdatedAt()
        );
    }

    public IndustryResponse toResponse(Industry industry) {
        return new IndustryResponse(
                industry.getId(),
                industry.getName(),
                industry.getDescription(),
                industry.getMentorProfiles() == null ? 0 : industry.getMentorProfiles().size(),
                industry.getCreatedAt(),
                industry.getUpdatedAt()
        );
    }

    public JobFunctionResponse toResponse(JobFunction jobFunction) {
        return new JobFunctionResponse(
                jobFunction.getId(),
                jobFunction.getName(),
                jobFunction.getDescription(),
                jobFunction.getMentorProfiles() == null ? 0 : jobFunction.getMentorProfiles().size(),
                jobFunction.getCreatedAt(),
                jobFunction.getUpdatedAt()
        );
    }

    public ReferenceResponse toReference(Company company) {
        return company == null ? null : new ReferenceResponse(company.getId(), company.getName());
    }

    public ReferenceResponse toReference(Industry industry) {
        return industry == null ? null : new ReferenceResponse(industry.getId(), industry.getName());
    }

    public ReferenceResponse toReference(JobFunction jobFunction) {
        return jobFunction == null ? null : new ReferenceResponse(jobFunction.getId(), jobFunction.getName());
    }
}
