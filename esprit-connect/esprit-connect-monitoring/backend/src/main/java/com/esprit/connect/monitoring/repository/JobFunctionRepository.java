package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.JobFunction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobFunctionRepository extends JpaRepository<JobFunction, Long> {
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
