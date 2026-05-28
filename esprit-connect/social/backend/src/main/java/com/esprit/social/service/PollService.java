package com.esprit.social.service;

import com.esprit.social.dto.request.CreatePollRequest;
import com.esprit.social.dto.response.PollResponse;
import com.esprit.social.entity.*;
import com.esprit.social.exception.BadRequestException;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.repository.*;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PollService {

    private final PollRepository pollRepository;
    private final PollVoteRepository pollVoteRepository;
    private final PostRepository postRepository;
    private final NotificationService notificationService;

    public PollResponse createPoll(Long postId, CreatePollRequest req) {
        User currentUser = SecurityUtils.getCurrentUser();
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));
        if (!post.getAuthor().getId().equals(currentUser.getId())) {
            throw new BadRequestException("Vous ne pouvez créer un sondage que sur vos propres posts");
        }
        if (pollRepository.findByPostId(postId).isPresent()) {
            throw new BadRequestException("Ce post a déjà un sondage");
        }

        Poll poll = Poll.builder()
                .post(post)
                .question(req.getQuestion())
                .expiresAt(req.getExpiresAt())
                .build();

        List<PollOption> options = req.getOptions().stream()
                .map(text -> PollOption.builder().poll(poll).text(text).build())
                .collect(Collectors.toList());
        poll.setOptions(options);

        return toResponse(pollRepository.save(poll));
    }

    @Transactional(readOnly = true)
    public PollResponse getPoll(Long postId) {
        Poll poll = pollRepository.findByPostId(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Sondage pour le post", postId));
        return toResponse(poll);
    }

    public PollResponse vote(Long postId, Long optionId) {
        User currentUser = SecurityUtils.getCurrentUser();
        Poll poll = pollRepository.findByPostId(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Sondage pour le post", postId));

        if (pollVoteRepository.existsByPollIdAndUserId(poll.getId(), currentUser.getId())) {
            throw new BadRequestException("Vous avez déjà voté sur ce sondage");
        }

        PollOption option = poll.getOptions().stream()
                .filter(o -> o.getId().equals(optionId))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Option introuvable"));

        pollVoteRepository.save(PollVote.builder()
                .poll(poll)
                .option(option)
                .user(currentUser)
                .build());

        notificationService.notifyPollVote(currentUser, poll.getPost());
        return toResponse(pollRepository.findById(poll.getId()).orElse(poll));
    }

    private PollResponse toResponse(Poll poll) {
        Long myVoteOptionId = null;
        try {
            Long userId = SecurityUtils.getCurrentUserId();
            Optional<PollVote> myVote = pollVoteRepository.findByPollIdAndUserId(poll.getId(), userId);
            if (myVote.isPresent()) {
                myVoteOptionId = myVote.get().getOption().getId();
            }
        } catch (Exception ignored) {}

        int totalVotes = poll.getOptions().stream()
                .mapToInt(o -> o.getVotes().size()).sum();

        List<PollResponse.PollOptionResponse> opts = poll.getOptions().stream().map(o -> {
            int count = o.getVotes().size();
            double pct = totalVotes > 0 ? (count * 100.0 / totalVotes) : 0;
            return PollResponse.PollOptionResponse.builder()
                    .id(o.getId())
                    .text(o.getText())
                    .votes(count)
                    .percent(Math.round(pct * 10.0) / 10.0)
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
}
