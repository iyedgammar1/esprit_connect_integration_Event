package com.esprit.social.service;

import com.esprit.social.dto.request.ReactionRequest;
import com.esprit.social.service.NotificationService;
import com.esprit.social.dto.response.ReactionResponse;
import com.esprit.social.entity.Post;
import com.esprit.social.entity.Reaction;
import com.esprit.social.entity.User;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.mapper.SocialMapper;
import com.esprit.social.repository.PostRepository;
import com.esprit.social.repository.ReactionRepository;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class ReactionService {

    private final ReactionRepository reactionRepository;
    private final PostRepository postRepository;
    private final SocialMapper mapper;
    private final NotificationService notificationService;

    /**
     * Toggle intelligent :
     *  - Pas de réaction existante → créer
     *  - Même type → supprimer (toggle off)
     *  - Type différent → mettre à jour
     *
     * @return la réaction créée/mise à jour, ou null si supprimée (toggle off)
     */
    public ReactionResponse toggleReaction(Long postId, ReactionRequest req) {
        User currentUser = SecurityUtils.getCurrentUser();

        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        Optional<Reaction> existing = reactionRepository.findByUserIdAndPostId(currentUser.getId(), postId);

        if (existing.isPresent()) {
            Reaction reaction = existing.get();

            if (reaction.getType() == req.getType()) {
                // Même réaction → supprimer (toggle off)
                reactionRepository.delete(reaction);
                return null;
            } else {
                // Réaction différente → mettre à jour
                reaction.setType(req.getType());
                return mapper.toReactionResponse(reactionRepository.save(reaction));
            }
        } else {
            // Nouvelle réaction
            Reaction reaction = Reaction.builder()
                    .user(currentUser)
                    .post(post)
                    .type(req.getType())
                    .build();
            ReactionResponse response = mapper.toReactionResponse(reactionRepository.save(reaction));
            notificationService.notifyReaction(currentUser, post);
            return response;
        }
    }

    @Transactional(readOnly = true)
    public Optional<ReactionResponse> getMyReaction(Long postId) {
        Long userId = SecurityUtils.getCurrentUserId();
        return reactionRepository.findByUserIdAndPostId(userId, postId)
                .map(mapper::toReactionResponse);
    }
}
