package com.esprit.social.controller;

import com.esprit.social.dto.request.CreatePostRequest;
import com.esprit.social.dto.request.UpdatePostRequest;
import com.esprit.social.dto.response.PageResponse;
import com.esprit.social.dto.response.PostResponse;
import com.esprit.social.service.PostService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
@Tag(name = "Publications", description = "Gestion du fil social – CRUD posts, recherche et administration")
public class PostController {

    private final PostService postService;

    // =========================================================
    //  FrontOffice – Fil social
    // =========================================================

    @Operation(summary = "Fil d'actualité", description = "Retourne les posts actifs triés par date décroissante")
    @GetMapping
    public ResponseEntity<PageResponse<PostResponse>> getFeed(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String type) {
        return ResponseEntity.ok(postService.getFeed(page, size, type));
    }

    @Operation(summary = "Détail d'un post")
    @GetMapping("/{id}")
    public ResponseEntity<PostResponse> getPost(@Parameter(description = "ID du post") @PathVariable Long id) {
        return ResponseEntity.ok(postService.getPost(id));
    }

    @Operation(summary = "Posts d'un utilisateur")
    @GetMapping("/user/{userId}")
    public ResponseEntity<PageResponse<PostResponse>> getPostsByUser(
            @Parameter(description = "ID de l'auteur") @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(postService.getPostsByUser(userId, page, size));
    }

    @Operation(summary = "Recherche par mot-clé")
    @GetMapping("/search")
    public ResponseEntity<PageResponse<PostResponse>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(postService.searchPosts(keyword, page, size));
    }

    @Operation(summary = "Posts par hashtag")
    @GetMapping("/tag/{tagName}")
    public ResponseEntity<PageResponse<PostResponse>> getByTag(
            @PathVariable String tagName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(postService.getPostsByTag(tagName, page, size));
    }

    @Operation(summary = "Créer un post", description = "Limite : 10 posts par heure. Les #hashtags du contenu sont extraits automatiquement")
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> createPost(@Valid @RequestBody CreatePostRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.createPost(req));
    }

    @Operation(summary = "Modifier un post", description = "Réservé à l'auteur ou à un ADMIN")
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> updatePost(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePostRequest req) {
        return ResponseEntity.ok(postService.updatePost(id, req));
    }

    @Operation(summary = "Supprimer un post", description = "Suppression en cascade : commentaires et réactions inclus")
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> deletePost(@PathVariable Long id) {
        postService.deletePost(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Épingler / désépingler un post sur son profil")
    @PatchMapping("/{id}/pin")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> togglePin(@PathVariable Long id) {
        return ResponseEntity.ok(postService.togglePin(id));
    }

    // =========================================================
    //  BackOffice – Administration
    // =========================================================

    @Operation(summary = "[ADMIN] Tous les posts", description = "Inclut les posts masqués et supprimés")
    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponse<PostResponse>> getAllAdmin(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(postService.getAllPostsAdmin(page, size));
    }

    @Operation(summary = "[ADMIN] Masquer un post")
    @PatchMapping("/admin/{id}/hide")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PostResponse> hidePost(@PathVariable Long id) {
        return ResponseEntity.ok(postService.hidePost(id));
    }

    @Operation(summary = "[ADMIN] Restaurer un post")
    @PatchMapping("/admin/{id}/restore")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PostResponse> restorePost(@PathVariable Long id) {
        return ResponseEntity.ok(postService.restorePost(id));
    }
}
