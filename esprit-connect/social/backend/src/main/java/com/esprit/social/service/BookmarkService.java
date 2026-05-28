package com.esprit.social.service;

import com.esprit.social.dto.response.PostResponse;
import com.esprit.social.entity.Bookmark;
import com.esprit.social.entity.Post;
import com.esprit.social.entity.User;
import com.esprit.social.exception.ResourceNotFoundException;
import com.esprit.social.repository.BookmarkRepository;
import com.esprit.social.repository.PostRepository;
import com.esprit.social.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BookmarkService {

    private final BookmarkRepository bookmarkRepository;
    private final PostRepository postRepository;
    private final PostService postService;

    /** Ajoute ou supprime le favori. Retourne true si maintenant bookmarké. */
    public boolean toggleBookmark(Long postId) {
        User currentUser = SecurityUtils.getCurrentUser();
        Long userId = currentUser.getId();

        if (bookmarkRepository.existsByUserIdAndPostId(userId, postId)) {
            bookmarkRepository.deleteByUserIdAndPostId(userId, postId);
            return false;
        } else {
            Post post = postRepository.findById(postId)
                    .orElseThrow(() -> new ResourceNotFoundException("Publication introuvable"));
            bookmarkRepository.save(Bookmark.builder()
                    .user(currentUser)
                    .post(post)
                    .build());
            return true;
        }
    }

    /** Retourne les posts bookmarkés de l'utilisateur courant, du plus récent au plus ancien. */
    @Transactional(readOnly = true)
    public List<PostResponse> getMyBookmarks() {
        Long userId = SecurityUtils.getCurrentUserId();
        List<Long> postIds = bookmarkRepository.findPostIdsByUserId(userId);
        return postIds.stream()
                .map(postService::getPost)
                .toList();
    }
}
