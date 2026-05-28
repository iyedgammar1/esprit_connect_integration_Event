package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.JobFunctionRequest;
import com.esprit.connect.monitoring.dto.JobFunctionResponse;

import java.util.List;

public interface JobFunctionService {
    List<JobFunctionResponse> findAll();
    JobFunctionResponse findById(Long id);
    JobFunctionResponse create(JobFunctionRequest request);
    JobFunctionResponse update(Long id, JobFunctionRequest request);
    void delete(Long id);
}
