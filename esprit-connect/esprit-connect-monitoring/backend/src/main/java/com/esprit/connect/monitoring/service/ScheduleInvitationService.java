package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.ScheduleInvitationRequest;
import com.esprit.connect.monitoring.dto.ScheduleInvitationResponse;

import java.util.List;

public interface ScheduleInvitationService {
    ScheduleInvitationResponse create(ScheduleInvitationRequest request);
    List<ScheduleInvitationResponse> findSentByUser(Long userId);
    List<ScheduleInvitationResponse> findReceivedByUser(Long userId);
    List<ScheduleInvitationResponse> findMySent();
    List<ScheduleInvitationResponse> findMyReceived();
    ScheduleInvitationResponse findById(Long id);
    ScheduleInvitationResponse cancel(Long id);
    ScheduleInvitationResponse accept(Long id);
    ScheduleInvitationResponse decline(Long id);
    void delete(Long id);
}
