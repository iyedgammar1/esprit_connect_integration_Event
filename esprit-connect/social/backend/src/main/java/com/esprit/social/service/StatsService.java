package com.esprit.social.service;

import com.esprit.social.dto.response.StatsResponse;
import com.esprit.social.entity.Post;
import com.esprit.social.entity.Report;
import com.esprit.social.repository.CommentRepository;
import com.esprit.social.repository.PostRepository;
import com.esprit.social.repository.ReactionRepository;
import com.esprit.social.repository.ReportRepository;
import com.esprit.social.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {

    private static final int TIMELINE_DAYS = 30;
    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_LOCAL_DATE;

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final ReactionRepository reactionRepository;
    private final UserRepository userRepository;
    private final ReportRepository reportRepository;

    @PreAuthorize("hasRole('ADMIN')")
    public StatsResponse getStats() {
        long totalPosts = postRepository.countByStatus(Post.PostStatus.ACTIVE);
        long totalComments = commentRepository.count();
        long totalReactions = reactionRepository.count();
        long totalUsers = userRepository.count();
        long totalReports = reportRepository.count();
        long pendingReports = reportRepository.countByStatus(Report.ReportStatus.PENDING);

        List<StatsResponse.UserStatEntry> topUsers = postRepository.findTopAuthors(PageRequest.of(0, 10))
                .stream()
                .map(row -> StatsResponse.UserStatEntry.builder()
                        .userId((Long) row[0])
                        .userName((String) row[1])
                        .postCount((Long) row[2])
                        .build())
                .collect(Collectors.toList());

        Map<String, Long> postsByType = postRepository.countByType().stream()
                .collect(Collectors.toMap(r -> r[0].toString(), r -> (Long) r[1]));

        Map<String, Long> reactionsByType = reactionRepository.countByTypeGlobal().stream()
                .collect(Collectors.toMap(r -> r[0].toString(), r -> (Long) r[1]));

        Map<String, Long> usersByRole = userRepository.countByRole().stream()
                .collect(Collectors.toMap(r -> r[0].toString(), r -> (Long) r[1]));

        return StatsResponse.builder()
                .totalPosts(totalPosts)
                .totalComments(totalComments)
                .totalReactions(totalReactions)
                .totalUsers(totalUsers)
                .totalReports(totalReports)
                .pendingReports(pendingReports)
                .topUsers(topUsers)
                .postsByType(postsByType)
                .reactionsByType(reactionsByType)
                .usersByRole(usersByRole)
                .postsTimeline(buildTimeline())
                .build();
    }

    /** Construit une série continue (30 jours), avec 0 pour les jours sans posts. */
    private List<StatsResponse.TimeSeriesPoint> buildTimeline() {
        LocalDate today = LocalDate.now();
        LocalDate from = today.minusDays(TIMELINE_DAYS - 1L);

        Map<String, Long> raw = new LinkedHashMap<>();
        for (Object[] row : postRepository.countPerDaySince(from.atStartOfDay())) {
            // row[0] can be java.sql.Date or LocalDate depending on JDBC driver
            String key;
            if (row[0] instanceof Date d) {
                key = d.toLocalDate().format(ISO);
            } else if (row[0] instanceof LocalDate ld) {
                key = ld.format(ISO);
            } else if (row[0] instanceof LocalDateTime ldt) {
                key = ldt.toLocalDate().format(ISO);
            } else {
                key = row[0].toString();
            }
            raw.put(key, ((Number) row[1]).longValue());
        }

        List<StatsResponse.TimeSeriesPoint> out = new java.util.ArrayList<>(TIMELINE_DAYS);
        for (int i = 0; i < TIMELINE_DAYS; i++) {
            LocalDate d = from.plusDays(i);
            String key = d.format(ISO);
            out.add(StatsResponse.TimeSeriesPoint.builder()
                    .date(key)
                    .count(raw.getOrDefault(key, 0L))
                    .build());
        }
        return out;
    }
}
