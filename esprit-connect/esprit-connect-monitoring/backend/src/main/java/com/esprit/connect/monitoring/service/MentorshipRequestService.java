package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.MentorshipRequestRequest;
import com.esprit.connect.monitoring.dto.MentorshipRequestResponse;

import java.util.List;

public interface MentorshipRequestService {
    List<MentorshipRequestResponse> findAll();
    List<MentorshipRequestResponse> findSentByUser(Long userId);
    List<MentorshipRequestResponse> findReceivedByUser(Long userId);
    MentorshipRequestResponse findById(Long id);
    MentorshipRequestResponse create(MentorshipRequestRequest request);
    MentorshipRequestResponse follow(Long mentorProfileId);
    MentorshipRequestResponse update(Long id, MentorshipRequestRequest request);
    void delete(Long id);
}
