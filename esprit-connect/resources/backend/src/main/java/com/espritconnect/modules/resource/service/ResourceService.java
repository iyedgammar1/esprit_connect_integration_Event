package com.espritconnect.modules.resource.service;

import com.espritconnect.modules.resource.dto.request.CreateResourceRequest;
import com.espritconnect.modules.resource.dto.request.ProcessResourceRequest;
import com.espritconnect.modules.resource.dto.request.UpdateResourceRequest;
import com.espritconnect.modules.resource.dto.response.ResourceResponse;
import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ResourceService {

    /** Dossiers racines approuvés (parent_id IS NULL, status=APPROVED). */
    Page<ResourceResponse> getPublishedResources(Pageable pageable);

    /** Enfants approuvés d'un dossier donné. */
    Page<ResourceResponse> getChildren(Long parentId, Pageable pageable);

    Page<ResourceResponse> getMyResources(Long authorId, Pageable pageable);

    Page<ResourceResponse> getAllForAdmin(ResourceStatus status, Pageable pageable);

    ResourceResponse getById(Long id);

    ResourceResponse create(CreateResourceRequest dto, Long authorId);

    ResourceResponse process(Long id, ProcessResourceRequest dto, Long adminId);

    ResourceResponse update(Long id, UpdateResourceRequest dto);

    void delete(Long id, Long requesterId);

    void adminDelete(Long id);
}
