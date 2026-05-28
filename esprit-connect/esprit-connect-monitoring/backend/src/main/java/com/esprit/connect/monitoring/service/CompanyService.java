package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.CompanyRequest;
import com.esprit.connect.monitoring.dto.CompanyResponse;

import java.util.List;

public interface CompanyService {
    List<CompanyResponse> findAll();
    CompanyResponse findById(Long id);
    CompanyResponse create(CompanyRequest request);
    CompanyResponse update(Long id, CompanyRequest request);
    void delete(Long id);
}
