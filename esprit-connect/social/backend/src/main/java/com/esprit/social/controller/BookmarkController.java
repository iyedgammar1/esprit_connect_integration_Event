package com.esprit.social.controller;

import com.esprit.social.dto.response.PostResponse;
import com.esprit.social.service.BookmarkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class BookmarkController {

    private final BookmarkService bookmarkService;

    /** Toggle favori : POST /api/posts/{id}/bookmark */
    @PostMapping("/api/posts/{id}/bookmark")
    public ResponseEntity<Map<String, Object>> toggle(@PathVariable Long id) {
        boolean bookmarked = bookmarkService.toggleBookmark(id);
        return ResponseEntity.ok(Map.of("bookmarked", bookmarked));
    }

    /** Liste des favoris : GET /api/bookmarks */
    @GetMapping("/api/bookmarks")
    public ResponseEntity<List<PostResponse>> myBookmarks() {
        return ResponseEntity.ok(bookmarkService.getMyBookmarks());
    }
}
