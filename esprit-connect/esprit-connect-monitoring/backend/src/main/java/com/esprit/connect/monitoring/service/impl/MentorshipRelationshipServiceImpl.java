package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.MentorshipRelationshipRequest;
import com.esprit.connect.monitoring.dto.MentorshipRelationshipResponse;
import com.esprit.connect.monitoring.entity.MentorshipRelationship;
import com.esprit.connect.monitoring.entity.MentorshipRequest;
import com.esprit.connect.monitoring.enums.RequestStatus;
import com.esprit.connect.monitoring.mapper.MentorshipRelationshipMapper;
import com.esprit.connect.monitoring.repository.MentorshipRelationshipRepository;
import com.esprit.connect.monitoring.repository.MentorshipRequestRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MentorshipRelationshipService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class MentorshipRelationshipServiceImpl implements MentorshipRelationshipService {
    private final MentorshipRelationshipRepository relationshipRepository;
    private final MentorshipRequestRepository requestRepository;
    private final MentorshipRelationshipMapper relationshipMapper;
    private final CurrentUserService currentUserService;

    public MentorshipRelationshipServiceImpl(MentorshipRelationshipRepository relationshipRepository,
                                             MentorshipRequestRepository requestRepository,
                                             MentorshipRelationshipMapper relationshipMapper,
                                             CurrentUserService currentUserService) {
        this.relationshipRepository = relationshipRepository;
        this.requestRepository = requestRepository;
        this.relationshipMapper = relationshipMapper;
        this.currentUserService = currentUserService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorshipRelationshipResponse> findAll() {
        return relationshipRepository.findAll().stream().map(relationshipMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorshipRelationshipResponse> findAsMentee(Long userId) {
        return relationshipRepository.findByMenteeId(userId).stream().map(relationshipMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorshipRelationshipResponse> findAsMentor(Long userId) {
        return relationshipRepository.findByMentorProfile_User_Id(userId).stream().map(relationshipMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MentorshipRelationshipResponse findById(Long id) {
        return relationshipMapper.toResponse(getEntity(id));
    }

    @Override
    public MentorshipRelationshipResponse create(MentorshipRelationshipRequest request) {
        if (request.requestId() == null) {
            throw new BadRequestException("La demande de mentoring est obligatoire.");
        }
        if (relationshipRepository.existsByRequestId(request.requestId())) {
            throw new BadRequestException("Une relation existe deja pour cette demande.");
        }
        MentorshipRequest mentorshipRequest = requestRepository.findById(request.requestId())
                .orElseThrow(() -> new ResourceNotFoundException("Demande de mentoring introuvable avec id " + request.requestId()));
        if (mentorshipRequest.getStatus() != RequestStatus.ACCEPTED) {
            throw new BadRequestException("La demande doit etre acceptee avant de creer une relation.");
        }
        MentorshipRelationship relationship = new MentorshipRelationship();
        relationship.setRequest(mentorshipRequest);
        relationship.setMentorProfile(mentorshipRequest.getMentorProfile());
        relationship.setMentee(mentorshipRequest.getRequester());
        relationship.setStatus(request.status() == null ? com.esprit.connect.monitoring.enums.RelationshipStatus.ACTIVE : request.status());
        relationship.setStartDate(request.startDate() == null ? LocalDate.now() : request.startDate());
        relationship.setEndDate(request.endDate());
        relationship.setNotes(request.notes());
        relationship.setCreatedBy(currentUserService.getCurrentUser());
        relationship.setUpdatedBy(currentUserService.getCurrentUser());
        mentorshipRequest.setRelationship(relationship);
        return relationshipMapper.toResponse(relationshipRepository.save(relationship));
    }

    @Override
    public MentorshipRelationshipResponse update(Long id, MentorshipRelationshipRequest request) {
        MentorshipRelationship relationship = getEntity(id);
        if (request.status() != null) {
            relationship.setStatus(request.status());
        }
        if (request.startDate() != null) {
            relationship.setStartDate(request.startDate());
        }
        relationship.setEndDate(request.endDate());
        if (request.notes() != null) {
            relationship.setNotes(request.notes());
        }
        relationship.setUpdatedBy(currentUserService.getCurrentUser());
        return relationshipMapper.toResponse(relationshipRepository.save(relationship));
    }

    @Override
    public void delete(Long id) {
        relationshipRepository.delete(getEntity(id));
    }

    private MentorshipRelationship getEntity(Long id) {
        return relationshipRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Relation de mentoring introuvable avec id " + id));
    }
}
