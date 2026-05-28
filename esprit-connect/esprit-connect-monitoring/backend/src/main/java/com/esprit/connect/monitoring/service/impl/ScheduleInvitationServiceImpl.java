package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.ScheduleInvitationRequest;
import com.esprit.connect.monitoring.dto.ScheduleInvitationResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.ScheduleInvitation;
import com.esprit.connect.monitoring.enums.ScheduleInvitationStatus;
import com.esprit.connect.monitoring.mapper.ScheduleInvitationMapper;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.repository.ScheduleInvitationRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.NotificationService;
import com.esprit.connect.monitoring.service.ScheduleInvitationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ScheduleInvitationServiceImpl implements ScheduleInvitationService {
    private final ScheduleInvitationRepository repository;
    private final AppUserRepository appUserRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final ScheduleInvitationMapper mapper;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    public ScheduleInvitationServiceImpl(ScheduleInvitationRepository repository,
                                         AppUserRepository appUserRepository,
                                         MentorProfileRepository mentorProfileRepository,
                                         ScheduleInvitationMapper mapper,
                                         CurrentUserService currentUserService,
                                         NotificationService notificationService) {
        this.repository = repository;
        this.appUserRepository = appUserRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
    }

    @Override
    public ScheduleInvitationResponse create(ScheduleInvitationRequest request) {
        if (request.fromDateTime().isAfter(request.toDateTime())) {
            throw new BadRequestException("La date de fin doit etre apres la date de debut.");
        }

        AppUser sender = currentUserService.getCurrentUser();
        AppUser recipient = appUserRepository.findById(request.recipientId())
                .orElseThrow(() -> new ResourceNotFoundException("Destinataire introuvable avec id " + request.recipientId()));

        if (recipient.getId().equals(sender.getId())) {
            throw new BadRequestException("Impossible de s'envoyer une invitation a soi-meme.");
        }

        ScheduleInvitation invitation = new ScheduleInvitation();
        invitation.setSender(sender);
        invitation.setRecipient(recipient);
        invitation.setFromDateTime(request.fromDateTime());
        invitation.setToDateTime(request.toDateTime());
        invitation.setTimezone(request.timezone());
        invitation.setMeetingType(request.meetingType());
        invitation.setTopic(request.topic());
        invitation.setBodyHtml(request.bodyHtml());
        invitation.setStatus(ScheduleInvitationStatus.PENDING);

        if (request.mentorProfileId() != null) {
            MentorProfile mentorProfile = mentorProfileRepository.findById(request.mentorProfileId())
                    .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + request.mentorProfileId()));
            invitation.setMentorProfile(mentorProfile);
        }

        invitation.setCreatedBy(sender);
        invitation.setUpdatedBy(sender);
        ScheduleInvitation saved = repository.save(invitation);
        notificationService.createSchedulingInvitationNotification(saved);
        return mapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ScheduleInvitationResponse> findSentByUser(Long userId) {
        return repository.findBySenderIdOrderByFromDateTimeDesc(userId).stream().map(mapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ScheduleInvitationResponse> findReceivedByUser(Long userId) {
        return repository.findByRecipientIdOrderByFromDateTimeDesc(userId).stream().map(mapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ScheduleInvitationResponse> findMySent() {
        return findSentByUser(currentUserService.getCurrentUser().getId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ScheduleInvitationResponse> findMyReceived() {
        return findReceivedByUser(currentUserService.getCurrentUser().getId());
    }

    @Override
    @Transactional(readOnly = true)
    public ScheduleInvitationResponse findById(Long id) {
        return mapper.toResponse(getEntity(id));
    }

    @Override
    public ScheduleInvitationResponse cancel(Long id) {
        ScheduleInvitation invitation = getEntity(id);
        AppUser current = currentUserService.getCurrentUser();
        if (!invitation.getSender().getId().equals(current.getId())) {
            throw new BadRequestException("Seul l'expediteur peut annuler cette invitation.");
        }
        invitation.setStatus(ScheduleInvitationStatus.CANCELLED);
        invitation.setUpdatedBy(current);
        return mapper.toResponse(repository.save(invitation));
    }

    @Override
    public ScheduleInvitationResponse accept(Long id) {
        return updateStatusAsRecipient(id, ScheduleInvitationStatus.ACCEPTED);
    }

    @Override
    public ScheduleInvitationResponse decline(Long id) {
        return updateStatusAsRecipient(id, ScheduleInvitationStatus.DECLINED);
    }

    @Override
    public void delete(Long id) {
        repository.delete(getEntity(id));
    }

    private ScheduleInvitationResponse updateStatusAsRecipient(Long id, ScheduleInvitationStatus status) {
        ScheduleInvitation invitation = getEntity(id);
        AppUser current = currentUserService.getCurrentUser();
        if (!invitation.getRecipient().getId().equals(current.getId())) {
            throw new BadRequestException("Seul le destinataire peut repondre a cette invitation.");
        }
        invitation.setStatus(status);
        invitation.setUpdatedBy(current);
        return mapper.toResponse(repository.save(invitation));
    }

    private ScheduleInvitation getEntity(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation introuvable avec id " + id));
    }
}
