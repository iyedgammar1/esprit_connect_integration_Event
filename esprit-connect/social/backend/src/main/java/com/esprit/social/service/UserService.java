package com.esprit.social.service;

import com.esprit.social.dto.request.UpdateProfileRequest;
import com.esprit.social.dto.response.PageResponse;
import com.esprit.social.dto.response.UserProfileResponse;
import com.esprit.social.entity.Post;
import com.esprit.social.entity.User;
import com.esprit.social.exception.BadRequestException;
import com.esprit.social.repository.FollowRepository;
import com.esprit.social.repository.PostRepository;
import com.esprit.social.repository.UserRepository;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final FollowRepository followRepository;
    private final PasswordEncoder passwordEncoder;

    public UserProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadRequestException("Utilisateur introuvable"));
        return toResponse(user);
    }

    public PageResponse<UserProfileResponse> getAllUsers(int page, int size) {
        Page<User> result = userRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
        return PageResponse.<UserProfileResponse>builder()
                .content(result.getContent().stream().map(this::toResponse).toList())
                .page(result.getNumber())
                .size(result.getSize())
                .totalElements(result.getTotalElements())
                .totalPages(result.getTotalPages())
                .last(result.isLast())
                .build();
    }

    public PageResponse<UserProfileResponse> searchUsers(String keyword, int page, int size) {
        Page<User> result = userRepository.searchByKeyword(keyword, PageRequest.of(page, size));
        return PageResponse.<UserProfileResponse>builder()
                .content(result.getContent().stream().map(this::toResponse).toList())
                .page(result.getNumber())
                .size(result.getSize())
                .totalElements(result.getTotalElements())
                .totalPages(result.getTotalPages())
                .last(result.isLast())
                .build();
    }

    public UserProfileResponse updateProfile(Long userId, UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadRequestException("Utilisateur introuvable"));

        if (req.getFullName() != null && !req.getFullName().isBlank()) {
            user.setFullName(req.getFullName().trim());
        }

        if (req.getNewPassword() != null && !req.getNewPassword().isBlank()) {
            if (req.getCurrentPassword() == null
                    || !passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
                throw new BadRequestException("Mot de passe actuel incorrect");
            }
            user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        }

        return toResponse(userRepository.save(user));
    }

    private UserProfileResponse toResponse(User user) {
        long postCount = postRepository.countByAuthorIdAndStatus(user.getId(), Post.PostStatus.ACTIVE);
        long followersCount = followRepository.countByFollowingId(user.getId());
        long followingCount = followRepository.countByFollowerId(user.getId());
        boolean followedByMe = false;
        try {
            Long currentId = SecurityUtils.getCurrentUserId();
            followedByMe = followRepository.existsByFollowerIdAndFollowingId(currentId, user.getId());
        } catch (Exception ignored) {}

        return UserProfileResponse.builder()
                .userId(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .createdAt(user.getCreatedAt().toString())
                .postCount(postCount)
                .followersCount(followersCount)
                .followingCount(followingCount)
                .followedByMe(followedByMe)
                .build();
    }
}
