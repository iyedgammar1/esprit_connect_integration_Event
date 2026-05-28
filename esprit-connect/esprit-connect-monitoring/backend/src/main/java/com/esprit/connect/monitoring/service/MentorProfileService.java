package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.MentorProfileRequest;
import com.esprit.connect.monitoring.dto.MentorProfileResponse;

import java.util.List;

public interface MentorProfileService {
    List<MentorProfileResponse> findAll();
    List<MentorProfileResponse> findSuggested();
    List<MentorProfileResponse> findInCurrentUserLocation();
    MentorProfileResponse findMine();
    MentorProfileResponse findById(Long id);
    MentorProfileResponse create(MentorProfileRequest request);
    MentorProfileResponse update(Long id, MentorProfileRequest request);
    void delete(Long id);
}
