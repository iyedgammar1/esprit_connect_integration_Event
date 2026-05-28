package com.espritconnect.modules.admin.repository;

import com.espritconnect.modules.admin.entity.DashboardKpi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DashboardKpiRepository extends JpaRepository<DashboardKpi, Long> {

    List<DashboardKpi> findByKpiKeyAndSnapshotDateBetween(String kpiKey, LocalDate start, LocalDate end);

    Optional<DashboardKpi> findTopByKpiKeyOrderBySnapshotDateDesc(String kpiKey);
}
