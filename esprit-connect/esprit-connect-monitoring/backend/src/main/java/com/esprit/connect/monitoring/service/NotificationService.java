package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.NotificationResponse;
import com.esprit.connect.monitoring.entity.MentorshipRequest;
import com.esprit.connect.monitoring.entity.ScheduleInvitation;
import com.esprit.connect.monitoring.entity.VideoCallSession;
import com.esprit.connect.monitoring.enums.FollowRequestStatus;

import java.util.List;

public interface NotificationService {
    List<NotificationResponse> findMine();
    List<NotificationResponse> findMine(int page, int size);
    long countUnreadMine();
    NotificationResponse markAsRead(Long id);
    void markAllAsRead();
    NotificationResponse updateFollowRequestStatus(Long id, FollowRequestStatus status);
    NotificationResponse createSchedulingInvitationNotification(ScheduleInvitation invitation);
    NotificationResponse createFollowRequestNotification(MentorshipRequest request);
    NotificationResponse createVideoCallIncomingNotification(VideoCallSession session);
}
