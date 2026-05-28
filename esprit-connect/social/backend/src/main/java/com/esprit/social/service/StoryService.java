package com.esprit.social.service;

import com.esprit.social.dto.request.CreateStoryRequest;
import com.esprit.social.dto.response.StoryResponse;
import com.esprit.social.entity.Story;
import com.esprit.social.entity.User;
import com.esprit.social.exception.ForbiddenException;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.repository.StoryRepository;
import com.esprit.social.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class StoryService {

    private final StoryRepository storyRepository;
    private final UserRepository userRepository;

    public List<StoryResponse> getActiveStories() {
        LocalDateTime since = LocalDateTime.now().minusHours(24);
        return storyRepository.findByCreatedAtAfterOrderByCreatedAtAsc(since)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public StoryResponse createStory(Long userId, CreateStoryRequest req) {
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        String bg = (req.backgroundColor() != null && !req.backgroundColor().isBlank())
                ? req.backgroundColor() : "#ED1C24";
        Story story = Story.builder()
                .author(author)
                .content(req.content())
                .mediaUrl(req.mediaUrl())
                .backgroundColor(bg)
                .build();
        return toResponse(storyRepository.save(story));
    }

    public void deleteStory(Long userId, Long storyId) {
        Story story = storyRepository.findById(storyId)
                .orElseThrow(() -> new ResourceNotFoundException("Story introuvable"));
        if (!story.getAuthor().getId().equals(userId)) {
            throw new ForbiddenException("Accès interdit");
        }
        storyRepository.delete(story);
    }

    /** Supprime automatiquement les stories de plus de 24h — toutes les heures */
    @Scheduled(fixedRate = 3_600_000)
    @Transactional
    public void purgeExpiredStories() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        storyRepository.deleteByCreatedAtBefore(cutoff);
        log.info("[Story] Purge des stories expirées (avant {})", cutoff);
    }

    private StoryResponse toResponse(Story s) {
        return new StoryResponse(
                s.getId(),
                s.getAuthor().getId(),
                s.getAuthor().getFullName(),
                s.getContent(),
                s.getMediaUrl(),
                s.getBackgroundColor(),
                s.getCreatedAt()
        );
    }
}
