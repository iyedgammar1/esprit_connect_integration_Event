package com.espritconnect.modules.resource.controller;

import com.espritconnect.modules.resource.dto.request.ProcessResourceRequest;
import com.espritconnect.modules.resource.dto.request.UpdateResourceRequest;
import com.espritconnect.modules.resource.dto.response.ResourceResponse;
import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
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
@RequestMapping("/api/admin/resources")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminResourceController {

    private final ResourceService resourceService;
    private final SecurityUtils securityUtils;

    @GetMapping
    public Page<ResourceResponse> getAll(@RequestParam(required = false) ResourceStatus status,
                                         Pageable pageable) {
        return resourceService.getAllForAdmin(status, pageable);
    }

    @GetMapping("/{id}")
    public ResourceResponse getById(@PathVariable Long id) {
        return resourceService.getById(id);
    }

    @PutMapping("/{id}")
    public ResourceResponse updateResource(@PathVariable Long id, @Valid @RequestBody UpdateResourceRequest dto) {
        return resourceService.update(id, dto);
    }

    @PatchMapping("/{id}")
    public ResourceResponse process(@PathVariable Long id, @Valid @RequestBody ProcessResourceRequest dto) {
        return resourceService.process(id, dto, securityUtils.currentUserId());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteResource(@PathVariable Long id) {
        resourceService.adminDelete(id);
    }
}
