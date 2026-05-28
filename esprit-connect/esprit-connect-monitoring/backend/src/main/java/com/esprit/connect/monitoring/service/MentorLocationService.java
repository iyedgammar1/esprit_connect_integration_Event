package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.MapLocationClusterResponse;
import com.esprit.connect.monitoring.dto.MentorMapItemResponse;

import java.util.List;

public interface MentorLocationService {
    List<MapLocationClusterResponse> findMapClusters(Double latitude, Double longitude, Double radiusKm);

    List<MentorMapItemResponse> findMentorsNear(Double latitude, Double longitude, Double radiusKm);
}
