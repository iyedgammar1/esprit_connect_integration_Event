package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.AppUserRequest;
import com.esprit.connect.monitoring.dto.AppUserResponse;
import com.esprit.connect.monitoring.dto.UserLocationRequest;
import com.esprit.connect.monitoring.dto.UserLocationResponse;

import java.util.List;

public interface AppUserService {
    List<AppUserResponse> findAll();
    AppUserResponse findCurrent();
    AppUserResponse findById(Long id);
    AppUserResponse create(AppUserRequest request);
    AppUserResponse update(Long id, AppUserRequest request);
    UserLocationResponse findCurrentLocation();
    UserLocationResponse updateCurrentLocation(UserLocationRequest request);
    void delete(Long id);
}
