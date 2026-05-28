package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.AiCoachRequest;
import com.esprit.connect.monitoring.dto.AiCoachResponse;
import com.esprit.connect.monitoring.dto.MessageModerationRequest;
import com.esprit.connect.monitoring.dto.MessageModerationResponse;

public interface StudentAiAssistantService {
    AiCoachResponse coach(AiCoachRequest request);
    MessageModerationResponse moderate(MessageModerationRequest request);
}
