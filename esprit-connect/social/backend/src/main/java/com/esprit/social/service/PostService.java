package com.esprit.social.service;

import com.esprit.social.dto.request.CreatePostRequest;
import com.esprit.social.dto.request.UpdatePostRequest;
import com.esprit.social.dto.response.PageResponse;
import com.esprit.social.dto.response.PostResponse;
import com.esprit.social.dto.response.PollResponse;
import com.esprit.social.entity.*;
import com.esprit.social.exception.BadRequestException;
import com.esprit.social.exception.ForbiddenException;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.mapper.SocialMapper;
import com.esprit.social.repository.*;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PostService {

    private static final int RATE_LIMIT_PER_HOUR = 10;
    private static final Pattern HASHTAG_PATTERN = Pattern.compile("#(\\w+)");

    private final PostRepository postRepository;
    private final TagRepository tagRepository;
    private final ReactionRepository reactionRepository;
    private final CommentRepository commentRepository;
    private final PollRepository pollRepository;
    private final PollVoteRepository pollVoteRepository;
    private final BookmarkRepository bookmarkRepository;
    private final SocialMapper mapper;
    private final NotificationService notificationService;

    // =========================================================
    //  CREATE – Lier l'utilisateur connecté + extraire hashtags
    // =========================================================

    public PostResponse createPost(CreatePostRequest req) {
        User currentUser = SecurityUtils.getCurrentUser();
        enforceRateLimit(currentUser.getId());

        // Collecte des tags : ceux fournis explicitement + hashtags extraits du contenu
        Set<String> allTagNames = new HashSet<>();
        if (req.getTags() != null) {
            req.getTags().stream()
                    .map(t -> t.toLowerCase().replaceAll("^#", ""))
                    .forEach(allTagNames::add);
        }
        extractHashtags(req.getContent()).forEach(allTagNames::add);

        Set<Tag> tags = resolveOrCreateTags(allTagNames);

        Post.PostType postType = Post.PostType.TEXT;
        if (req.getType() != null) {
            try { postType = Post.PostType.valueOf(req.getType()); } catch (IllegalArgumentException ignored) {}
        }

        Post post = Post.builder()
                .author(currentUser)
                .content(req.getContent())
                .mediaUrl(req.getMediaUrl())
                .type(postType)
                .status(Post.PostStatus.ACTIVE)
                .tags(tags)
                .build();

        Post saved = postRepository.save(post);
        notificationService.notifyMentions(currentUser, saved, req.getContent());
        return buildPostResponse(saved, currentUser.getId());
    }

    // =========================================================
    //  READ
    // =========================================================

    @Transactional(readOnly = true)
    public PostResponse getPost(Long postId) {
        Post post = findActivePost(postId);
        Long currentUserId = tryGetCurrentUserId();
        return buildPostResponse(post, currentUserId);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostResponse> getFeed(int page, int size) {
        return getFeed(page, size, null);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostResponse> getFeed(int page, int size, String type) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Post> pageResult;
        if (type != null && !type.isBlank()) {
            try {
                Post.PostType postType = Post.PostType.valueOf(type.toUpperCase());
                pageResult = postRepository.findByStatusAndTypeOrderByCreatedAtDesc(Post.PostStatus.ACTIVE, postType, pageable);
            } catch (IllegalArgumentException e) {
                pageResult = postRepository.findByStatusOrderByCreatedAtDesc(Post.PostStatus.ACTIVE, pageable);
            }
        } else {
            pageResult = postRepository.findByStatusOrderByCreatedAtDesc(Post.PostStatus.ACTIVE, pageable);
        }
        Long currentUserId = tryGetCurrentUserId();
        List<PostResponse> content = pageResult.getContent().stream()
                .map(p -> buildPostResponse(p, currentUserId))
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostResponse> getPostsByUser(Long authorId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Post> pageResult = postRepository
                .findByAuthorIdAndStatusOrderByCreatedAtDesc(authorId, Post.PostStatus.ACTIVE, pageable);
        Long currentUserId = tryGetCurrentUserId();
        List<PostResponse> content = pageResult.getContent().stream()
                .map(p -> buildPostResponse(p, currentUserId))
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostResponse> searchPosts(String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Post> pageResult = postRepository.searchByKeyword(keyword, pageable);
        Long currentUserId = tryGetCurrentUserId();
        List<PostResponse> content = pageResult.getContent().stream()
                .map(p -> buildPostResponse(p, currentUserId))
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostResponse> getPostsByTag(String tagName, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Post> pageResult = postRepository.findByTagName(tagName.toLowerCase(), pageable);
        Long currentUserId = tryGetCurrentUserId();
        List<PostResponse> content = pageResult.getContent().stream()
                .map(p -> buildPostResponse(p, currentUserId))
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }

    // =========================================================
    //  UPDATE – Seul l'auteur ou un ADMIN peut modifier
    // =========================================================

    public PostResponse updatePost(Long postId, UpdatePostRequest req) {
        Post post = findActivePost(postId);
        User currentUser = SecurityUtils.getCurrentUser();
        checkOwnerOrAdmin(post.getAuthor().getId(), currentUser);

        post.setContent(req.getContent());
        post.setMediaUrl(req.getMediaUrl());
        if (req.getType() != null) {
            try { post.setType(Post.PostType.valueOf(req.getType())); } catch (IllegalArgumentException ignored) {}
        }

        // Mise à jour des tags
        Set<String> allTagNames = new HashSet<>();
        if (req.getTags() != null) {
            req.getTags().stream()
                    .map(t -> t.toLowerCase().replaceAll("^#", ""))
                    .forEach(allTagNames::add);
        }
        extractHashtags(req.getContent()).forEach(allTagNames::add);
        post.setTags(resolveOrCreateTags(allTagNames));

        Post saved = postRepository.save(post);
        return buildPostResponse(saved, currentUser.getId());
    }

    // =========================================================
    //  DELETE – Cascade automatique sur Comments + Reactions
    //  Seul l'auteur ou un ADMIN peut supprimer
    // =========================================================

    public void deletePost(Long postId) {
        Post post = findActivePost(postId);
        User currentUser = SecurityUtils.getCurrentUser();
        checkOwnerOrAdmin(post.getAuthor().getId(), currentUser);

        // Cascade ALL + orphanRemoval sur les relations → suppression automatique
        postRepository.delete(post);
    }

    // =========================================================
    //  ADMIN – Masquer / restaurer un post
    // =========================================================

    @PreAuthorize("hasRole('ADMIN')")
    public PostResponse hidePost(Long postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));
        post.setStatus(Post.PostStatus.HIDDEN);
        return buildPostResponse(postRepository.save(post), SecurityUtils.getCurrentUserId());
    }

    @PreAuthorize("hasRole('ADMIN')")
    public PostResponse restorePost(Long postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));
        post.setStatus(Post.PostStatus.ACTIVE);
        return buildPostResponse(postRepository.save(post), SecurityUtils.getCurrentUserId());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public PageResponse<PostResponse> getAllPostsAdmin(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Post> pageResult = postRepository.findAllByOrderByCreatedAtDesc(pageable);
        List<PostResponse> content = pageResult.getContent().stream()
                .map(p -> buildPostResponse(p, SecurityUtils.getCurrentUserId()))
                .collect(Collectors.toList());
        return mapper.toPageResponse(pageResult, content);
    }

    // =========================================================
    //  PIN – Épingler / désépingler (auteur uniquement)
    // =========================================================

    public PostResponse togglePin(Long postId) {
        Post post = findActivePost(postId);
        User currentUser = SecurityUtils.getCurrentUser();
        if (!post.getAuthor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Seul l'auteur peut épingler ce post");
        }
        post.setPinned(!post.isPinned());
        return buildPostResponse(postRepository.save(post), currentUser.getId());
    }

    // =========================================================
    //  Helpers privés
    // =========================================================

    private void enforceRateLimit(Long userId) {
        LocalDateTime oneHourAgo = LocalDateTime.now().minusHours(1);
        long count = postRepository.countByAuthorIdAndCreatedAtAfter(userId, oneHourAgo);
        if (count >= RATE_LIMIT_PER_HOUR) {
            throw new BadRequestException(
                    "Limite atteinte : vous ne pouvez publier que " + RATE_LIMIT_PER_HOUR + " posts par heure.");
        }
    }

    private Set<String> extractHashtags(String content) {
        Set<String> hashtags = new HashSet<>();
        if (content == null) return hashtags;
        Matcher m = HASHTAG_PATTERN.matcher(content);
        while (m.find()) {
            hashtags.add(m.group(1).toLowerCase());
        }
        return hashtags;
    }

    private Set<Tag> resolveOrCreateTags(Set<String> tagNames) {
        Set<Tag> tags = new HashSet<>();
        for (String name : tagNames) {
            Tag tag = tagRepository.findByName(name)
                    .orElseGet(() -> tagRepository.save(Tag.builder().name(name).build()));
            tags.add(tag);
        }
        return tags;
    }

    private Post findActivePost(Long postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));
        if (post.getStatus() != Post.PostStatus.ACTIVE) {
            throw new ResourceNotFoundException("Post", postId);
        }
        return post;
    }

    private void checkOwnerOrAdmin(Long ownerId, User currentUser) {
        if (!ownerId.equals(currentUser.getId()) && currentUser.getRole() != User.Role.ADMIN) {
            throw new ForbiddenException("Vous n'êtes pas autorisé à modifier ce post");
        }
    }

    private PostResponse buildPostResponse(Post post, Long currentUserId) {
        // Réactions regroupées par type
        List<Object[]> rawCounts = reactionRepository.countByTypeForPost(post.getId());
        Map<String, Long> reactionSummary = new HashMap<>();
        for (Object[] row : rawCounts) {
            reactionSummary.put(((Reaction.ReactionType) row[0]).name(), (Long) row[1]);
        }

        // Réaction de l'utilisateur courant
        String currentUserReaction = null;
        if (currentUserId != null) {
            Optional<Reaction> r = reactionRepository.findByUserIdAndPostId(currentUserId, post.getId());
            currentUserReaction = r.map(reaction -> reaction.getType().name()).orElse(null);
        }

        long commentCount = commentRepository.countByPostId(post.getId());

        // Sondage associé
        PollResponse poll = pollRepository.findByPostId(post.getId())
                .map(p -> mapper.toPollResponse(p, currentUserId, pollVoteRepository))
                .orElse(null);

        // Favori
        boolean bookmarked = currentUserId != null
                && bookmarkRepository.existsByUserIdAndPostId(currentUserId, post.getId());

        return mapper.toPostResponse(post, currentUserReaction, reactionSummary, commentCount, poll, bookmarked);
    }

    private Long tryGetCurrentUserId() {
        try {
            return SecurityUtils.getCurrentUserId();
        } catch (Exception e) {
            return null;
        }
    }
}
