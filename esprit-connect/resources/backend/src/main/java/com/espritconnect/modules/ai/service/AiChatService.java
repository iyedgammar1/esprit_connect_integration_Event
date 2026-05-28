package com.espritconnect.modules.ai.service;

import com.espritconnect.modules.ai.dto.AiChatRequest;
import com.espritconnect.modules.ai.dto.AiChatResponse;

public interface AiChatService {
    AiChatResponse chat(AiChatRequest request);
}
