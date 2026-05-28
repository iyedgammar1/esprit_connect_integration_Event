package com.espritconnect.modules.admin.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "dashboard_kpis",
        uniqueConstraints = @UniqueConstraint(
                name = "unique_kpi_date",
                columnNames = {"kpi_key", "snapshot_date"}
        )
)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardKpi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "kpi_key", nullable = false, length = 100)
    private String kpiKey;

    @Column(name = "kpi_value", nullable = false)
    private Double kpiValue;

    @Column(name = "snapshot_date", nullable = false)
    private LocalDate snapshotDate;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
