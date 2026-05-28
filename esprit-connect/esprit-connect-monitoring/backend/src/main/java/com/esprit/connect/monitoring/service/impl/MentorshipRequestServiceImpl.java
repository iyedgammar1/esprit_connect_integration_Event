package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.MentorshipRequestRequest;
import com.esprit.connect.monitoring.dto.MentorshipRequestResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.MentorshipRelationship;
import com.esprit.connect.monitoring.entity.MentorshipRequest;
import com.esprit.connect.monitoring.enums.RelationshipStatus;
import com.esprit.connect.monitoring.enums.RequestStatus;
import com.esprit.connect.monitoring.mapper.MentorshipRequestMapper;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.repository.MentorshipRelationshipRepository;
import com.esprit.connect.monitoring.repository.MentorshipRequestRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.MentorshipRequestService;
import com.esprit.connect.monitoring.service.NotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class MentorshipRequestServiceImpl implements MentorshipRequestService {
    private final MentorshipRequestRepository requestRepository;
    private final MentorshipRelationshipRepository relationshipRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final MentorshipRequestMapper requestMapper;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    public MentorshipRequestServiceImpl(MentorshipRequestRepository requestRepository,
                                        MentorshipRelationshipRepository relationshipRepository,
                                        MentorProfileRepository mentorProfileRepository,
                                        MentorshipRequestMapper requestMapper,
                                        CurrentUserService currentUserService,
                                        NotificationService notificationService) {
        this.requestRepository = requestRepository;
        this.relationshipRepository = relationshipRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.requestMapper = requestMapper;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorshipRequestResponse> findAll() {
        return requestRepository.findAll().stream().map(requestMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorshipRequestResponse> findSentByUser(Long userId) {
        return requestRepository.findByRequesterId(userId).stream().map(requestMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MentorshipRequestResponse> findReceivedByUser(Long userId) {
        return requestRepository.findByMentorProfile_User_Id(userId).stream().map(requestMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MentorshipRequestResponse findById(Long id) {
        return requestMapper.toResponse(getEntity(id));
    }

    @Override
    public MentorshipRequestResponse create(MentorshipRequestRequest request) {
        if (request.mentorProfileId() == null) {
            throw new BadRequestException("Le profil mentor est obligatoire.");
        }
        MentorProfile mentorProfile = mentorProfileRepository.findById(request.mentorProfileId())
                .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + request.mentorProfileId()));
        AppUser requester = currentUserService.resolveUserOrCurrent(request.requesterId());
        if (mentorProfile.getUser().getId().equals(requester.getId())) {
            throw new BadRequestException("Un mentor ne peut pas envoyer une demande a son propre profil.");
        }
        AppUser current = currentUserService.getCurrentUser();
        MentorshipRequest entity = new MentorshipRequest();
        entity.setMentorProfile(mentorProfile);
        entity.setRequester(requester);
        entity.setMessage(request.message());
        entity.setStatus(RequestStatus.PENDING);
        entity.setRequestedAt(LocalDateTime.now());
        entity.setCreatedBy(current);
        entity.setUpdatedBy(current);
        MentorshipRequest saved = requestRepository.save(entity);
        notificationService.createFollowRequestNotification(saved);
        return requestMapper.toResponse(saved);
    }

    @Override
    public MentorshipRequestResponse follow(Long mentorProfileId) {
        MentorProfile mentorProfile = mentorProfileRepository.findById(mentorProfileId)
                .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + mentorProfileId));
        AppUser requester = currentUserService.getCurrentUser();
        if (mentorProfile.getUser().getId().equals(requester.getId())) {
            throw new BadRequestException("Impossible de suivre son propre profil mentor.");
        }

        MentorshipRequest entity = requestRepository.findFirstByRequesterIdAndMentorProfileId(requester.getId(), mentorProfileId)
                .orElseGet(() -> {
                    MentorshipRequest created = new MentorshipRequest();
                    created.setMentorProfile(mentorProfile);
                    created.setRequester(requester);
                    created.setMessage("Followed from Find a Mentor.");
                    created.setRequestedAt(LocalDateTime.now());
                    created.setCreatedBy(requester);
                    return created;
                });
        RequestStatus previousStatus = entity.getStatus();

        entity.setStatus(RequestStatus.ACCEPTED);
        entity.setRespondedAt(LocalDateTime.now());
        entity.setUpdatedBy(requester);
        MentorshipRequest saved = requestRepository.save(entity);
        createRelationshipIfMissing(saved);
        if (previousStatus != RequestStatus.ACCEPTED) {
            notificationService.createFollowRequestNotification(saved);
        }
        return requestMapper.toResponse(requestRepository.save(saved));
    }

    @Override
    public MentorshipRequestResponse update(Long id, MentorshipRequestRequest request) {
        MentorshipRequest entity = getEntity(id);
        if (request.message() != null) {
            entity.setMessage(request.message());
        }
        if (request.mentorProfileId() != null && entity.getStatus() == RequestStatus.PENDING) {
            MentorProfile mentorProfile = mentorProfileRepository.findById(request.mentorProfileId())
                    .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + request.mentorProfileId()));
            entity.setMentorProfile(mentorProfile);
        }
        if (request.requesterId() != null && entity.getStatus() == RequestStatus.PENDING) {
            entity.setRequester(currentUserService.resolveUserOrCurrent(request.requesterId()));
        }
        if (request.status() != null && request.status() != entity.getStatus()) {
            changeStatus(entity, request.status());
        }
        entity.setUpdatedBy(currentUserService.getCurrentUser());
        return requestMapper.toResponse(requestRepository.save(entity));
    }

    @Override
    public void delete(Long id) {
        requestRepository.delete(getEntity(id));
    }

    private void changeStatus(MentorshipRequest request, RequestStatus newStatus) {
        request.setStatus(newStatus);
        request.setRespondedAt(LocalDateTime.now());
        if (newStatus == RequestStatus.ACCEPTED) {
            createRelationshipIfMissing(request);
        }
        if ((newStatus == RequestStatus.CANCELLED || newStatus == RequestStatus.REJECTED) && request.getRelationship() != null) {
            request.getRelationship().setStatus(RelationshipStatus.CANCELLED);
            request.getRelationship().setEndDate(LocalDate.now());
        }
    }

    private void createRelationshipIfMissing(MentorshipRequest request) {
        if (request.getRelationship() != null || relationshipRepository.existsByRequestId(request.getId())) {
            return;
        }
        MentorshipRelationship relationship = new MentorshipRelationship();
        relationship.setRequest(request);
        relationship.setMentorProfile(request.getMentorProfile());
        relationship.setMentee(request.getRequester());
        relationship.setStatus(RelationshipStatus.ACTIVE);
        relationship.setStartDate(LocalDate.now());
        relationship.setCreatedBy(currentUserService.getCurrentUser());
        relationship.setUpdatedBy(currentUserService.getCurrentUser());
        request.setRelationship(relationship);
        relationshipRepository.save(relationship);
    }

    private MentorshipRequest getEntity(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Demande de mentoring introuvable avec id " + id));
    }
}
