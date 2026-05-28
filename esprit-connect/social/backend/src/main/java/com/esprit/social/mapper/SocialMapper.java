package com.esprit.social.mapper;

import com.esprit.social.dto.response.*;
import com.esprit.social.entity.*;
import com.esprit.social.repository.CommentReactionRepository;
import com.esprit.social.repository.PollVoteRepository;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Mapper manuel Entity ↔ DTO.
 * Principe : les entités JPA ne sortent jamais du service layer.
 */
@Component
public class SocialMapper {

    // =========================================================
    //  POST
    // =========================================================

    public PostResponse toPostResponse(Post post) {
        return toPostResponse(post, null, Map.of(), 0L, null, false);
    }

    public PostResponse toPostResponse(Post post,
                                       String currentUserReaction,
                                       Map<String, Long> reactionSummary,
                                       long commentCount,
                                       PollResponse poll,
                                       boolean bookmarkedByMe) {
        Set<String> tagNames = post.getTags().stream()
                .map(Tag::getName)
                .collect(Collectors.toSet());

        long totalReactions = reactionSummary.values().stream().mapToLong(Long::longValue).sum();

        return PostResponse.builder()
                .id(post.getId())
                .authorId(post.getAuthor().getId())
                .authorName(post.getAuthor().getFullName())
                .content(post.getContent())
                .mediaUrl(post.getMediaUrl())
                .type(post.getType() != null ? post.getType().name() : "TEXT")
                .status(post.getStatus().name())
                .tags(tagNames)
                .commentCount(commentCount)
                .reactionCount(totalReactions)
                .reactionSummary(reactionSummary)
                .currentUserReaction(currentUserReaction)
                .pinned(post.isPinned())
                .bookmarkedByMe(bookmarkedByMe)
                .poll(poll)
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .build();
    }

    public <T> PageResponse<T> toPageResponse(Page<?> page, List<T> content) {
        return PageResponse.<T>builder()
                .content(content)
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    // =========================================================
    //  COMMENT
    // =========================================================

    public CommentResponse toCommentResponse(Comment comment) {
        return toCommentResponse(comment, null);
    }

    public CommentResponse toCommentResponse(Comment comment, CommentReactionRepository reactionRepo) {
        long likeCount = 0;
        boolean likedByMe = false;
        if (reactionRepo != null) {
            likeCount = reactionRepo.countByCommentId(comment.getId());
            try {
                Long userId = com.esprit.social.security.SecurityUtils.getCurrentUserId();
                likedByMe = reactionRepo.existsByUserIdAndCommentId(userId, comment.getId());
            } catch (Exception ignored) {}
        }

        List<CommentResponse> replies = comment.getReplies().stream()
                .map(r -> toCommentResponse(r, reactionRepo))
                .collect(Collectors.toList());

        return CommentResponse.builder()
                .id(comment.getId())
                .postId(comment.getPost().getId())
                .authorId(comment.getAuthor().getId())
                .authorName(comment.getAuthor().getFullName())
                .content(comment.getContent())
                .parentCommentId(comment.getParentComment() != null ? comment.getParentComment().getId() : null)
                .replies(replies)
                .likeCount(likeCount)
                .likedByMe(likedByMe)
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .build();
    }

    // =========================================================
    //  POLL
    // =========================================================

    public PollResponse toPollResponse(Poll poll, Long currentUserId, PollVoteRepository voteRepo) {
        Long myVoteOptionId = null;
        if (currentUserId != null) {
            Optional<PollVote> myVote = voteRepo.findByPollIdAndUserId(poll.getId(), currentUserId);
            if (myVote.isPresent()) {
                myVoteOptionId = myVote.get().getOption().getId();
            }
        }

        int totalVotes = poll.getOptions().stream().mapToInt(o -> o.getVotes().size()).sum();

        List<PollResponse.PollOptionResponse> opts = poll.getOptions().stream().map(o -> {
            int count = o.getVotes().size();
            double pct = totalVotes > 0 ? Math.round(count * 1000.0 / totalVotes) / 10.0 : 0;
            return PollResponse.PollOptionResponse.builder()
                    .id(o.getId())
                    .text(o.getText())
                    .votes(count)
                    .percent(pct)
                    .build();
        }).collect(Collectors.toList());

        return PollResponse.builder()
                .id(poll.getId())
                .postId(poll.getPost().getId())
                .question(poll.getQuestion())
                .expiresAt(poll.getExpiresAt())
                .createdAt(poll.getCreatedAt())
                .totalVotes(totalVotes)
                .myVoteOptionId(myVoteOptionId)
                .options(opts)
                .build();
    }

    // =========================================================
    //  REACTION (post)
    // =========================================================

    public ReactionResponse toReactionResponse(Reaction reaction) {
        return ReactionResponse.builder()
                .id(reaction.getId())
                .userId(reaction.getUser().getId())
                .userName(reaction.getUser().getFullName())
                .postId(reaction.getPost().getId())
                .type(reaction.getType().name())
                .createdAt(reaction.getCreatedAt())
                .build();
    }

    // =========================================================
    //  REPORT
    // =========================================================

    public ReportResponse toReportResponse(Report report) {
        return ReportResponse.builder()
                .id(report.getId())
                .reporterId(report.getReporter().getId())
                .reporterName(report.getReporter().getFullName())
                .postId(report.getPost() != null ? report.getPost().getId() : null)
                .commentId(report.getComment() != null ? report.getComment().getId() : null)
                .reason(report.getReason().name())
                .description(report.getDescription())
                .status(report.getStatus().name())
                .createdAt(report.getCreatedAt())
                .resolvedAt(report.getResolvedAt())
                .resolvedByName(report.getResolvedBy() != null ? report.getResolvedBy().getFullName() : null)
                .build();
    }
}
