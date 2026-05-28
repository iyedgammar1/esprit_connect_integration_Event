package com.esprit.social.service;

import com.esprit.social.entity.Follow;
import com.esprit.social.entity.User;
import com.esprit.social.exception.BadRequestException;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.repository.FollowRepository;
import com.esprit.social.repository.UserRepository;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class FollowService {

    private final FollowRepository followRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    /** Toggle follow – retourne true si désormais suivi, false si désuivi */
    public boolean toggleFollow(Long targetUserId) {
        User currentUser = SecurityUtils.getCurrentUser();
        if (currentUser.getId().equals(targetUserId)) {
            throw new BadRequestException("Vous ne pouvez pas vous suivre vous-même");
        }
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", targetUserId));

        Optional<Follow> existing = followRepository
                .findByFollowerIdAndFollowingId(currentUser.getId(), targetUserId);
        if (existing.isPresent()) {
            followRepository.delete(existing.get());
            return false;
        }
        followRepository.save(Follow.builder()
                .follower(currentUser)
                .following(targetUser)
                .build());
        notificationService.notifyFollow(currentUser, targetUser);
        return true;
    }

    @Transactional(readOnly = true)
    public boolean isFollowing(Long targetUserId) {
        try {
            Long currentUserId = SecurityUtils.getCurrentUserId();
            return followRepository.existsByFollowerIdAndFollowingId(currentUserId, targetUserId);
        } catch (Exception e) {
            return false;
        }
    }

    @Transactional(readOnly = true)
    public long getFollowerCount(Long userId) {
        return followRepository.countByFollowingId(userId);
    }

    @Transactional(readOnly = true)
    public long getFollowingCount(Long userId) {
        return followRepository.countByFollowerId(userId);
    }
}
