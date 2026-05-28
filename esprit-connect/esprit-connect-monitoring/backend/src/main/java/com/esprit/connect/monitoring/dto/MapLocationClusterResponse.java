package com.esprit.connect.monitoring.dto;

import java.util.List;

public record MapLocationClusterResponse(
        String clusterKey,
        String locationLabel,
        String locationAddress,
        String locationCity,
        String locationCountry,
        Double latitude,
        Double longitude,
        int mentorCount,
        List<MentorMapItemResponse> mentors
) {}
