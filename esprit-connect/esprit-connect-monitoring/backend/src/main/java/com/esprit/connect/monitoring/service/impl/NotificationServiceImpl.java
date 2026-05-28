package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.util.PaginationUtils;
import com.esprit.connect.monitoring.dto.NotificationResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.MentorshipRequest;
import com.esprit.connect.monitoring.entity.Notification;
import com.esprit.connect.monitoring.entity.ScheduleInvitation;
import com.esprit.connect.monitoring.entity.VideoCallSession;
import com.esprit.connect.monitoring.enums.CallType;
import com.esprit.connect.monitoring.enums.FollowRequestStatus;
import com.esprit.connect.monitoring.enums.NotificationStatus;
import com.esprit.connect.monitoring.enums.NotificationType;
import com.esprit.connect.monitoring.enums.RequestStatus;
import com.esprit.connect.monitoring.mapper.NotificationMapper;
import com.esprit.connect.monitoring.repository.MentoringNotificationRepository;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.NotificationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class NotificationServiceImpl implements NotificationService {
    private final MentoringNotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;
    private final CurrentUserService currentUserService;
    private final ObjectMapper objectMapper;

    public NotificationServiceImpl(MentoringNotificationRepository notificationRepository,
                                   NotificationMapper notificationMapper,
                                   CurrentUserService currentUserService,
                                   ObjectMapper objectMapper) {
        this.notificationRepository = notificationRepository;
        this.notificationMapper = notificationMapper;
        this.currentUserService = currentUserService;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> findMine() {
        return findMine(0, 50);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> findMine(int page, int size) {
        AppUser current = currentUserService.getCurrentUser();
        return notificationRepository.findByReceiverIdOrderByCreatedAtDesc(current.getId(), PaginationUtils.page(page, size)).stream()
                .map(notificationMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnreadMine() {
        AppUser current = currentUserService.getCurrentUser();
        return notificationRepository.countByReceiverIdAndStatus(current.getId(), NotificationStatus.UNREAD);
    }

    @Override
    public NotificationResponse markAsRead(Long id) {
        AppUser current = currentUserService.getCurrentUser();
        Notification notification = notificationRepository.findByIdAndReceiverId(id, current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable avec id " + id));
        notification.setStatus(NotificationStatus.READ);
        if (notification.getReadAt() == null) {
            notification.setReadAt(LocalDateTime.now());
        }
        return notificationMapper.toResponse(notificationRepository.save(notification));
    }

    @Override
    public void markAllAsRead() {
        AppUser current = currentUserService.getCurrentUser();
        List<Notification> notifications = notificationRepository.findByReceiverIdOrderByCreatedAtDesc(current.getId());
        LocalDateTime now = LocalDateTime.now();
        notifications.stream()
                .filter(notification -> notification.getStatus() == NotificationStatus.UNREAD)
                .forEach(notification -> {
                    notification.setStatus(NotificationStatus.READ);
                    notification.setReadAt(now);
                });
        notificationRepository.saveAll(notifications);
    }

    @Override
    public NotificationResponse updateFollowRequestStatus(Long id, FollowRequestStatus status) {
        AppUser current = currentUserService.getCurrentUser();
        Notification notification = notificationRepository.findByIdAndReceiverId(id, current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable avec id " + id));
        if (notification.getType() != NotificationType.FOLLOW_REQUEST) {
            throw new BadRequestException("Cette notification n'est pas une demande follow.");
        }
        notification.setFollowRequestStatus(status);
        notification.setStatus(NotificationStatus.READ);
        notification.setReadAt(LocalDateTime.now());
        return notificationMapper.toResponse(notificationRepository.save(notification));
    }

    @Override
    public NotificationResponse createSchedulingInvitationNotification(ScheduleInvitation invitation) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("scheduleInvitationId", invitation.getId());
        metadata.put("meetingDate", invitation.getFromDateTime().toLocalDate().toString());
        metadata.put("startTime", invitation.getFromDateTime().toLocalTime().toString());
        metadata.put("endTime", invitation.getToDateTime().toLocalTime().toString());
        metadata.put("timezone", invitation.getTimezone());
        metadata.put("meetingType", invitation.getMeetingType().name());
        metadata.put("topic", invitation.getTopic());
        metadata.put("body", invitation.getBodyHtml());
        metadata.put("status", invitation.getStatus().name());
        if (invitation.getMentorProfile() != null) {
            metadata.put("mentorProfileId", invitation.getMentorProfile().getId());
        }
        return create(
                NotificationType.SCHEDULING_INVITATION,
                invitation.getSender(),
                invitation.getRecipient(),
                "Meeting invitation",
                invitation.getSender().getFullName() + " sent you a meeting invitation.",
                "/monitoring/schedule-invitations/" + invitation.getId(),
                metadata,
                null
        );
    }

    @Override
    public NotificationResponse createFollowRequestNotification(MentorshipRequest request) {
        AppUser receiver = request.getMentorProfile().getUser();
        FollowRequestStatus notificationStatus = followStatusFor(request.getStatus());
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("mentorshipRequestId", request.getId());
        metadata.put("mentorProfileId", request.getMentorProfile().getId());
        metadata.put("followRequestStatus", notificationStatus.name());
        metadata.put("requestStatus", request.getStatus().name());
        return create(
                NotificationType.FOLLOW_REQUEST,
                request.getRequester(),
                receiver,
                notificationStatus == FollowRequestStatus.ACCEPTED ? "New mentoring follow" : "Follow request",
                notificationStatus == FollowRequestStatus.ACCEPTED
                        ? request.getRequester().getFullName() + " is now following your mentor profile."
                        : request.getRequester().getFullName() + " sent you a follow request.",
                null,
                metadata,
                notificationStatus
        );
    }

    private FollowRequestStatus followStatusFor(RequestStatus status) {
        if (status == RequestStatus.ACCEPTED) {
            return FollowRequestStatus.ACCEPTED;
        }
        if (status == RequestStatus.REJECTED || status == RequestStatus.CANCELLED) {
            return FollowRequestStatus.DECLINED;
        }
        return FollowRequestStatus.PENDING;
    }

    @Override
    public NotificationResponse createVideoCallIncomingNotification(VideoCallSession session) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("callId", session.getId());
        metadata.put("callType", CallType.VIDEO.name());
        metadata.put("meetingId", session.getMeetingId());
        metadata.put("actionType", "JOIN_VIDEO_CALL");
        metadata.put("status", session.getStatus().name());
        if (session.getMentorProfile() != null) {
            metadata.put("mentorProfileId", session.getMentorProfile().getId());
        }
        return create(
                NotificationType.VIDEO_CALL_INCOMING,
                session.getInitiator(),
                session.getRecipient(),
                "Incoming video call",
                session.getInitiator().getFullName() + " is calling you.",
                null,
                metadata,
                null
        );
    }

    private NotificationResponse create(NotificationType type,
                                        AppUser sender,
                                        AppUser receiver,
                                        String title,
                                        String message,
                                        String actionUrl,
                                        Map<String, Object> metadata,
                                        FollowRequestStatus followRequestStatus) {
        Notification notification = new Notification();
        notification.setType(type);
        notification.setSender(sender);
        notification.setReceiver(receiver);
        notification.setSenderName(sender.getFullName());
        notification.setReceiverName(receiver.getFullName());
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setStatus(NotificationStatus.UNREAD);
        notification.setActionUrl(actionUrl);
        notification.setMetadata(toJson(metadata));
        notification.setFollowRequestStatus(followRequestStatus);
        return notificationMapper.toResponse(notificationRepository.save(notification));
    }

    private String toJson(Map<String, Object> metadata) {
        try {
            return objectMapper.writeValueAsString(metadata == null ? Map.of() : metadata);
        } catch (Exception ignored) {
            return "{}";
        }
    }
}
