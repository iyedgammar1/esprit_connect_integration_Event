package com.espritconnect.modules.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiChatResponse {
    private String reply;
    /** Names of folders / files the AI used as context — for transparency to the user. */
    private List<String> sources;
    /** True if the AI key was missing and we used a fallback response. */
    private Boolean demoMode;
}
