package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.IndustryRequest;
import com.esprit.connect.monitoring.dto.IndustryResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.Industry;
import com.esprit.connect.monitoring.mapper.CatalogMapper;
import com.esprit.connect.monitoring.repository.IndustryRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.IndustryService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class IndustryServiceImpl implements IndustryService {
    private final IndustryRepository industryRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CatalogMapper catalogMapper;
    private final CurrentUserService currentUserService;

    public IndustryServiceImpl(IndustryRepository industryRepository, MentorProfileRepository mentorProfileRepository, CatalogMapper catalogMapper, CurrentUserService currentUserService) {
        this.industryRepository = industryRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.catalogMapper = catalogMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<IndustryResponse> findAll() {
        return industryRepository.findAll(Sort.by("name")).stream().map(catalogMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public IndustryResponse findById(Long id) {
        return catalogMapper.toResponse(getEntity(id));
    }

    @Override
    public IndustryResponse create(IndustryRequest request) {
        if (industryRepository.existsByNameIgnoreCase(request.name())) {
            throw new BadRequestException("Cette industrie existe deja.");
        }
        AppUser current = currentUserService.getCurrentUser();
        Industry industry = new Industry();
        industry.setName(request.name().trim());
        industry.setDescription(request.description());
        industry.setCreatedBy(current);
        industry.setUpdatedBy(current);
        return catalogMapper.toResponse(industryRepository.save(industry));
    }

    @Override
    public IndustryResponse update(Long id, IndustryRequest request) {
        Industry industry = getEntity(id);
        if (industryRepository.existsByNameIgnoreCaseAndIdNot(request.name(), id)) {
            throw new BadRequestException("Une autre industrie porte deja ce nom.");
        }
        industry.setName(request.name().trim());
        industry.setDescription(request.description());
        industry.setUpdatedBy(currentUserService.getCurrentUser());
        return catalogMapper.toResponse(industryRepository.save(industry));
    }

    @Override
    public void delete(Long id) {
        Industry industry = getEntity(id);
        if (mentorProfileRepository.existsByIndustryId(id)) {
            throw new BadRequestException("Impossible de supprimer cette industrie: des mentors y sont encore rattaches.");
        }
        industryRepository.delete(industry);
    }

    private Industry getEntity(Long id) {
        return industryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Industrie introuvable avec id " + id));
    }
}
