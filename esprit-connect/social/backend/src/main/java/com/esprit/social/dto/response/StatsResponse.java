package com.esprit.social.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data @Builder
public class StatsResponse {
    private long totalPosts;
    private long totalComments;
    private long totalReactions;
    private long totalUsers;
    private long pendingReports;
    private long totalReports;

    private List<UserStatEntry> topUsers;

    /** Répartition par type de post : { TEXT: n, IMAGE: n, ... } */
    private Map<String, Long> postsByType;

    /** Répartition par type de réaction : { LIKE: n, LOVE: n, ... } */
    private Map<String, Long> reactionsByType;

    /** Répartition des utilisateurs par rôle */
    private Map<String, Long> usersByRole;

    /** Série temporelle : posts créés par jour (30 derniers jours) */
    private List<TimeSeriesPoint> postsTimeline;

    @Data @Builder
    public static class UserStatEntry {
        private Long userId;
        private String userName;
        private long postCount;
    }

    @Data @Builder
    public static class TimeSeriesPoint {
        private String date;   // yyyy-MM-dd
        private long count;
    }
}
