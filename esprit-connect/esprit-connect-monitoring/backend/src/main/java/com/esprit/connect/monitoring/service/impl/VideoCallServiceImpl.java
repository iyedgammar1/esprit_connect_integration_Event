package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.common.util.PaginationUtils;
import com.esprit.connect.monitoring.dto.UserInteractionRequest;
import com.esprit.connect.monitoring.dto.VideoCallEndRequest;
import com.esprit.connect.monitoring.dto.VideoCallRequest;
import com.esprit.connect.monitoring.dto.VideoCallResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorProfile;
import com.esprit.connect.monitoring.entity.VideoCallSession;
import com.esprit.connect.monitoring.enums.InteractionType;
import com.esprit.connect.monitoring.enums.VideoCallStatus;
import com.esprit.connect.monitoring.mapper.VideoCallMapper;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.MentorProfileRepository;
import com.esprit.connect.monitoring.repository.VideoCallSessionRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.NotificationService;
import com.esprit.connect.monitoring.service.UserInteractionService;
import com.esprit.connect.monitoring.service.VideoCallService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class VideoCallServiceImpl implements VideoCallService {
    private final VideoCallSessionRepository videoCallSessionRepository;
    private final AppUserRepository appUserRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final CurrentUserService currentUserService;
    private final UserInteractionService userInteractionService;
    private final VideoCallMapper videoCallMapper;
    private final NotificationService notificationService;
    private final long pendingTimeoutSeconds;

    public VideoCallServiceImpl(VideoCallSessionRepository videoCallSessionRepository,
                                AppUserRepository appUserRepository,
                                MentorProfileRepository mentorProfileRepository,
                                CurrentUserService currentUserService,
                                UserInteractionService userInteractionService,
                                VideoCallMapper videoCallMapper,
                                NotificationService notificationService,
                                @Value("${app.video-call.pending-timeout-seconds:120}") long pendingTimeoutSeconds) {
        this.videoCallSessionRepository = videoCallSessionRepository;
        this.appUserRepository = appUserRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.currentUserService = currentUserService;
        this.userInteractionService = userInteractionService;
        this.videoCallMapper = videoCallMapper;
        this.notificationService = notificationService;
        this.pendingTimeoutSeconds = Math.max(30, pendingTimeoutSeconds);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VideoCallResponse> findHistoryWithContact(Long contactUserId) {
        return findHistoryWithContact(contactUserId, 0, 50);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VideoCallResponse> findHistoryWithContact(Long contactUserId, int page, int size) {
        AppUser current = currentUserService.getCurrentUser();
        return videoCallSessionRepository.findBetween(current.getId(), contactUserId, PaginationUtils.page(page, size)).stream()
                .map(videoCallMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<VideoCallResponse> findMyHistory() {
        return findMyHistory(0, 50);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VideoCallResponse> findMyHistory(int page, int size) {
        AppUser current = currentUserService.getCurrentUser();
        return videoCallSessionRepository.findForUser(current.getId(), PaginationUtils.page(page, size)).stream()
                .map(videoCallMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public VideoCallResponse findById(Long id) {
        return videoCallMapper.toResponse(getEntity(id));
    }

    @Override
    public VideoCallResponse start(VideoCallRequest request) {
        AppUser initiator = currentUserService.getCurrentUser();
        AppUser recipient = appUserRepository.findById(request.recipientId())
                .orElseThrow(() -> new ResourceNotFoundException("Destinataire introuvable avec id " + request.recipientId()));
        if (initiator.getId().equals(recipient.getId())) {
            throw new BadRequestException("Impossible de demarrer un appel avec vous-meme.");
        }
        if (hasBlockingActiveCall(initiator.getId(), recipient.getId())) {
            throw new BadRequestException("Un appel est deja en attente ou en cours avec cette personne.");
        }
        MentorProfile mentorProfile = request.mentorProfileId() == null
                ? mentorProfileRepository.findByUserId(recipient.getId()).orElse(null)
                : mentorProfileRepository.findById(request.mentorProfileId())
                .orElseThrow(() -> new ResourceNotFoundException("Profil mentor introuvable avec id " + request.mentorProfileId()));

        VideoCallSession session = new VideoCallSession();
        session.setInitiator(initiator);
        session.setRecipient(recipient);
        session.setMentorProfile(mentorProfile);
        session.setMeetingId(StringUtils.hasText(request.meetingId()) ? request.meetingId().trim() : generateMeetingId());
        session.setDisplayName(StringUtils.hasText(request.displayName()) ? request.displayName().trim() : initiator.getFullName());
        session.setStatus(VideoCallStatus.REQUESTED);
        VideoCallSession saved = videoCallSessionRepository.save(session);
        notificationService.createVideoCallIncomingNotification(saved);

        userInteractionService.record(new UserInteractionRequest(
                recipient.getId(),
                mentorProfile == null ? null : mentorProfile.getId(),
                InteractionType.VIDEO_CALL_STARTED,
                "Video call started with " + recipient.getFullName(),
                saved.getMeetingId()
        ));
        return videoCallMapper.toResponse(saved);
    }

    @Override
    public VideoCallResponse join(Long id) {
        VideoCallSession session = getEntity(id);
        AppUser current = currentUserService.getCurrentUser();
        assertParticipant(session, current.getId());
        session.setStatus(VideoCallStatus.JOINED);
        if (session.getStartedAt() == null) {
            session.setStartedAt(LocalDateTime.now());
        }
        return videoCallMapper.toResponse(videoCallSessionRepository.save(session));
    }

    @Override
    public VideoCallResponse end(Long id, VideoCallEndRequest request) {
        VideoCallSession session = getEntity(id);
        AppUser current = currentUserService.getCurrentUser();
        assertParticipant(session, current.getId());
        LocalDateTime endedAt = LocalDateTime.now();
        session.setStatus(VideoCallStatus.ENDED);
        session.setEndedAt(endedAt);
        if (request.durationSeconds() != null) {
            session.setDurationSeconds(request.durationSeconds());
        } else if (session.getStartedAt() != null) {
            session.setDurationSeconds((int) Duration.between(session.getStartedAt(), endedAt).getSeconds());
        }

        userInteractionService.record(new UserInteractionRequest(
                session.getRecipient().getId(),
                session.getMentorProfile() == null ? null : session.getMentorProfile().getId(),
                InteractionType.VIDEO_CALL_ENDED,
                "Video call ended with " + session.getRecipient().getFullName(),
                session.getMeetingId()
        ));
        return videoCallMapper.toResponse(videoCallSessionRepository.save(session));
    }

    @Override
    public VideoCallResponse cancel(Long id) {
        VideoCallSession session = getEntity(id);
        AppUser current = currentUserService.getCurrentUser();
        assertParticipant(session, current.getId());
        session.setStatus(VideoCallStatus.CANCELLED);
        session.setEndedAt(LocalDateTime.now());
        return videoCallMapper.toResponse(videoCallSessionRepository.save(session));
    }

    private VideoCallSession getEntity(Long id) {
        return videoCallSessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appel video introuvable avec id " + id));
    }

    private void assertParticipant(VideoCallSession session, Long userId) {
        if (!session.getInitiator().getId().equals(userId) && !session.getRecipient().getId().equals(userId)) {
            throw new ResourceNotFoundException("Appel video introuvable avec id " + session.getId());
        }
    }

    private boolean hasBlockingActiveCall(Long firstUserId, Long secondUserId) {
        List<VideoCallSession> activeCalls = videoCallSessionRepository.findActiveBetween(
                firstUserId,
                secondUserId,
                List.of(VideoCallStatus.REQUESTED, VideoCallStatus.JOINED)
        );
        if (activeCalls.isEmpty()) {
            return false;
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime staleBefore = now.minusSeconds(pendingTimeoutSeconds);
        List<VideoCallSession> staleRequestedCalls = activeCalls.stream()
                .filter(call -> call.getStatus() == VideoCallStatus.REQUESTED)
                .filter(call -> call.getCreatedAt() != null && call.getCreatedAt().isBefore(staleBefore))
                .toList();
        staleRequestedCalls.forEach(call -> {
            call.setStatus(VideoCallStatus.CANCELLED);
            call.setEndedAt(now);
        });
        if (!staleRequestedCalls.isEmpty()) {
            videoCallSessionRepository.saveAll(staleRequestedCalls);
        }

        return activeCalls.stream().anyMatch(call -> call.getStatus() == VideoCallStatus.REQUESTED || call.getStatus() == VideoCallStatus.JOINED);
    }

    private String generateMeetingId() {
        return UUID.randomUUID().toString().replace("-", " ").substring(0, 23);
    }
}
