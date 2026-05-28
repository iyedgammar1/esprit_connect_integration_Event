package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.GeocodingResultResponse;

import java.util.List;

public interface GeocodingService {
    List<GeocodingResultResponse> search(String query);
}
