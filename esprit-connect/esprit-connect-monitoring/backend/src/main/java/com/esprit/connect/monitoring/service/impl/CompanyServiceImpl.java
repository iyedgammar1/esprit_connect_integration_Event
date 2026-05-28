package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.CompanyRequest;
import com.esprit.connect.monitoring.dto.CompanyResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.Company;
import com.esprit.connect.monitoring.mapper.CatalogMapper;
import com.esprit.connect.monitoring.repository.CompanyRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.CompanyService;
import com.esprit.connect.monitoring.service.CurrentUserService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CompanyServiceImpl implements CompanyService {
    private final CompanyRepository companyRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CatalogMapper catalogMapper;
    private final CurrentUserService currentUserService;

    public CompanyServiceImpl(CompanyRepository companyRepository, MentorProfileRepository mentorProfileRepository, CatalogMapper catalogMapper, CurrentUserService currentUserService) {
        this.companyRepository = companyRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.catalogMapper = catalogMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CompanyResponse> findAll() {
        return companyRepository.findAll(Sort.by("name")).stream().map(catalogMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CompanyResponse findById(Long id) {
        return catalogMapper.toResponse(getEntity(id));
    }

    @Override
    public CompanyResponse create(CompanyRequest request) {
        if (companyRepository.existsByNameIgnoreCase(request.name())) {
            throw new BadRequestException("Cette entreprise existe deja.");
        }
        AppUser current = currentUserService.getCurrentUser();
        Company company = new Company();
        company.setName(request.name().trim());
        company.setDescription(request.description());
        company.setLogoUrl(request.logoUrl());
        company.setCreatedBy(current);
        company.setUpdatedBy(current);
        return catalogMapper.toResponse(companyRepository.save(company));
    }

    @Override
    public CompanyResponse update(Long id, CompanyRequest request) {
        Company company = getEntity(id);
        if (companyRepository.existsByNameIgnoreCaseAndIdNot(request.name(), id)) {
            throw new BadRequestException("Une autre entreprise porte deja ce nom.");
        }
        company.setName(request.name().trim());
        company.setDescription(request.description());
        company.setLogoUrl(request.logoUrl());
        company.setUpdatedBy(currentUserService.getCurrentUser());
        return catalogMapper.toResponse(companyRepository.save(company));
    }

    @Override
    public void delete(Long id) {
        Company company = getEntity(id);
        if (mentorProfileRepository.existsByCompanyId(id)) {
            throw new BadRequestException("Impossible de supprimer cette entreprise: des mentors y sont encore rattaches.");
        }
        companyRepository.delete(company);
    }

    private Company getEntity(Long id) {
        return companyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Entreprise introuvable avec id " + id));
    }
}
