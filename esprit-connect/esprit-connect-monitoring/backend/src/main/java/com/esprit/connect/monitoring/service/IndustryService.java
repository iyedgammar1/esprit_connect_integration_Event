package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.IndustryRequest;
import com.esprit.connect.monitoring.dto.IndustryResponse;

import java.util.List;

public interface IndustryService {
    List<IndustryResponse> findAll();
    IndustryResponse findById(Long id);
    IndustryResponse create(IndustryRequest request);
    IndustryResponse update(Long id, IndustryRequest request);
    void delete(Long id);
}
