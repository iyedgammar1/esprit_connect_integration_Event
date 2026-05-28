package com.espritconnect.modules.admin.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardResponse {

    private Long totalUsers;
    private Long activeUsers;
    private Long newUsersThisWeek;
    private Long newUsersThisMonth;
    private Long totalPosts;
    private Long totalOpportunities;
    private Long totalEvents;
    private Long pendingReports;
    private Double engagementRate;
    private List<KpiPoint> userGrowth;
    private List<KpiPoint> postGrowth;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class KpiPoint {
        private LocalDate date;
        private Long value;
    }
}
