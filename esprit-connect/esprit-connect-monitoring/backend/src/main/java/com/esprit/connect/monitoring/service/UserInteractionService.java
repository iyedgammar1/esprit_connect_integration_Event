package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.UserInteractionRequest;
import com.esprit.connect.monitoring.dto.UserInteractionResponse;

import java.util.List;

public interface UserInteractionService {
    List<UserInteractionResponse> findMine();
    UserInteractionResponse record(UserInteractionRequest request);
}
