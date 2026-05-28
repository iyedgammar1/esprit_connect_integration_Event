package com.espritconnect.modules.resource.controller;

import com.espritconnect.modules.resource.dto.request.CreateResourceRequest;
import com.espritconnect.modules.resource.dto.response.ResourceResponse;
import com.espritconnect.modules.resource.service.ResourceService;
import com.espritconnect.shared.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ResourceController {

    private final ResourceService resourceService;
    private final SecurityUtils securityUtils;

    /** Ressources approuvées, visibles par tous les utilisateurs connectés. */
    @GetMapping("/resources")
    @PreAuthorize("isAuthenticated()")
    public Page<ResourceResponse> getPublishedResources(Pageable pageable) {
        return resourceService.getPublishedResources(pageable);
    }

    @GetMapping("/resources/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResourceResponse getResource(@PathVariable Long id) {
        return resourceService.getById(id);
    }

    /** Liste des enfants approuvés d'un dossier. */
    @GetMapping("/resources/{id}/children")
    @PreAuthorize("isAuthenticated()")
    public Page<ResourceResponse> getChildren(@PathVariable Long id, Pageable pageable) {
        return resourceService.getChildren(id, pageable);
    }

    @PostMapping("/resources")
    @PreAuthorize("isAuthenticated()")
    @ResponseStatus(HttpStatus.CREATED)
    public ResourceResponse publishResource(@Valid @RequestBody CreateResourceRequest dto) {
        return resourceService.create(dto, securityUtils.currentUserId());
    }

    @GetMapping("/me/resources")
    @PreAuthorize("isAuthenticated()")
    public Page<ResourceResponse> getMyResources(Pageable pageable) {
        return resourceService.getMyResources(securityUtils.currentUserId(), pageable);
    }

    @DeleteMapping("/resources/{id}")
    @PreAuthorize("isAuthenticated()")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteResource(@PathVariable Long id) {
        resourceService.delete(id, securityUtils.currentUserId());
    }
}
