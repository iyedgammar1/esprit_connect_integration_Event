package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.JobFunctionRequest;
import com.esprit.connect.monitoring.dto.JobFunctionResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.JobFunction;
import com.esprit.connect.monitoring.mapper.CatalogMapper;
import com.esprit.connect.monitoring.repository.JobFunctionRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.JobFunctionService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class JobFunctionServiceImpl implements JobFunctionService {
    private final JobFunctionRepository jobFunctionRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CatalogMapper catalogMapper;
    private final CurrentUserService currentUserService;

    public JobFunctionServiceImpl(JobFunctionRepository jobFunctionRepository, MentorProfileRepository mentorProfileRepository, CatalogMapper catalogMapper, CurrentUserService currentUserService) {
        this.jobFunctionRepository = jobFunctionRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.catalogMapper = catalogMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobFunctionResponse> findAll() {
        return jobFunctionRepository.findAll(Sort.by("name")).stream().map(catalogMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public JobFunctionResponse findById(Long id) {
        return catalogMapper.toResponse(getEntity(id));
    }

    @Override
    public JobFunctionResponse create(JobFunctionRequest request) {
        if (jobFunctionRepository.existsByNameIgnoreCase(request.name())) {
            throw new BadRequestException("Cette fonction existe deja.");
        }
        AppUser current = currentUserService.getCurrentUser();
        JobFunction jobFunction = new JobFunction();
        jobFunction.setName(request.name().trim());
        jobFunction.setDescription(request.description());
        jobFunction.setCreatedBy(current);
        jobFunction.setUpdatedBy(current);
        return catalogMapper.toResponse(jobFunctionRepository.save(jobFunction));
    }

    @Override
    public JobFunctionResponse update(Long id, JobFunctionRequest request) {
        JobFunction jobFunction = getEntity(id);
        if (jobFunctionRepository.existsByNameIgnoreCaseAndIdNot(request.name(), id)) {
            throw new BadRequestException("Une autre fonction porte deja ce nom.");
        }
        jobFunction.setName(request.name().trim());
        jobFunction.setDescription(request.description());
        jobFunction.setUpdatedBy(currentUserService.getCurrentUser());
        return catalogMapper.toResponse(jobFunctionRepository.save(jobFunction));
    }

    @Override
    public void delete(Long id) {
        JobFunction jobFunction = getEntity(id);
        if (mentorProfileRepository.existsByJobFunctionId(id)) {
            throw new BadRequestException("Impossible de supprimer cette fonction: des mentors y sont encore rattaches.");
        }
        jobFunctionRepository.delete(jobFunction);
    }

    private JobFunction getEntity(Long id) {
        return jobFunctionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fonction introuvable avec id " + id));
    }
}
