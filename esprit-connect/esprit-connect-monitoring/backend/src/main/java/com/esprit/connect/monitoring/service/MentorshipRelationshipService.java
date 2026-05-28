package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.MentorshipRelationshipRequest;
import com.esprit.connect.monitoring.dto.MentorshipRelationshipResponse;

import java.util.List;

public interface MentorshipRelationshipService {
    List<MentorshipRelationshipResponse> findAll();
    List<MentorshipRelationshipResponse> findAsMentee(Long userId);
    List<MentorshipRelationshipResponse> findAsMentor(Long userId);
    MentorshipRelationshipResponse findById(Long id);
    MentorshipRelationshipResponse create(MentorshipRelationshipRequest request);
    MentorshipRelationshipResponse update(Long id, MentorshipRelationshipRequest request);
    void delete(Long id);
}
