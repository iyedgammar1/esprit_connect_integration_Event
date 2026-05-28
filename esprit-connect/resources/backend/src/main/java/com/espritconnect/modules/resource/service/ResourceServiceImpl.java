package com.espritconnect.modules.resource.service;

import com.espritconnect.modules.auth.entity.User;
import com.espritconnect.modules.auth.entity.enums.UserRole;
import com.espritconnect.modules.auth.repository.UserRepository;
import com.espritconnect.modules.notification.entity.enums.NotificationType;
import com.espritconnect.modules.notification.service.NotificationService;
import com.espritconnect.modules.resource.dto.request.CreateResourceRequest;
import com.espritconnect.modules.resource.dto.request.ProcessResourceRequest;
import com.espritconnect.modules.resource.dto.request.UpdateResourceRequest;
import com.espritconnect.modules.resource.dto.response.ResourceResponse;
import com.espritconnect.modules.resource.entity.ResourcePublication;
import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
import com.espritconnect.modules.resource.repository.ResourcePublicationRepository;
import com.espritconnect.shared.exception.BusinessException;
import com.espritconnect.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResourceServiceImpl implements ResourceService {

    private final ResourcePublicationRepository resourceRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public Page<ResourceResponse> getPublishedResources(Pageable pageable) {
        // Seulement les dossiers racines (parent_id IS NULL)
        return resourceRepository
                .findByParentIdIsNullAndStatusOrderByCreatedAtDesc(ResourceStatus.APPROVED, pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ResourceResponse> getChildren(Long parentId, Pageable pageable) {
        return resourceRepository
                .findByParentIdAndStatusOrderByCreatedAtDesc(parentId, ResourceStatus.APPROVED, pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ResourceResponse> getMyResources(Long authorId, Pageable pageable) {
        return resourceRepository.findByAuthorIdOrderByCreatedAtDesc(authorId, pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ResourceResponse> getAllForAdmin(ResourceStatus status, Pageable pageable) {
        // L'admin voit UNIQUEMENT les dossiers racines (parent_id IS NULL)
        // sur sa page principale. Les fichiers enfants en attente sont validés
        // depuis les notifications (lien reviewId=…).
        Page<ResourcePublication> page = (status == null)
                ? resourceRepository.findByParentIdIsNullOrderByCreatedAtDesc(pageable)
                : resourceRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        return page.map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public ResourceResponse getById(Long id) {
        return resourceRepository.findById(id).map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Ressource introuvable: id=" + id));
    }

    @Override
    @Transactional
    public ResourceResponse create(CreateResourceRequest dto, Long authorId) {
        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable: id=" + authorId));

        boolean isAdmin = author.getRole() == UserRole.ADMIN;
        boolean isFolder = dto.getParentId() == null;

        // Règles métier :
        //  - Seul un admin peut créer un dossier racine (parent_id IS NULL)
        //  - Tout utilisateur authentifié peut ajouter un fichier dans un dossier existant
        //  - Un fichier (parent_id != NULL) doit avoir un document_url
        if (isFolder && !isAdmin) {
            throw new BusinessException("Seuls les administrateurs peuvent créer un dossier.");
        }
        if (!isFolder) {
            // Vérifier que le parent existe et est lui-même un dossier racine
            ResourcePublication parent = resourceRepository.findById(dto.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Dossier parent introuvable: id=" + dto.getParentId()));
            if (parent.getParentId() != null) {
                throw new BusinessException("Imbrication interdite : le parent doit être un dossier racine.");
            }
            if (dto.getDocumentUrl() == null || dto.getDocumentUrl().isBlank()) {
                throw new BusinessException("L'URL du document est obligatoire pour un fichier.");
            }
        }

        // Dossier racine créé par admin → APPROVED direct
        // Fichier ajouté par admin → APPROVED direct
        // Fichier ajouté par un autre rôle → PENDING (validation admin)
        ResourceStatus initialStatus = isAdmin ? ResourceStatus.APPROVED : ResourceStatus.PENDING;

        // NB : la colonne document_url a un NOT NULL en base (héritage du schema initial).
        // On stocke "" pour un dossier afin de respecter la contrainte sans casser la sémantique
        // (toResponse() considère "" comme isFolder=true).
        ResourcePublication saved = resourceRepository.save(ResourcePublication.builder()
                .author(author)
                .title(dto.getTitle())
                .description(dto.getDescription())
                .documentUrl(isFolder ? "" : dto.getDocumentUrl())
                .coverImageUrl(dto.getCoverImageUrl())
                .itemCount(dto.getItemCount() != null ? dto.getItemCount() : (isFolder ? 0 : 1))
                .status(initialStatus)
                .parentId(dto.getParentId())
                .processedBy(isAdmin ? author : null)
                .processedAt(isAdmin ? LocalDateTime.now() : null)
                .build());

        log.info("Nouvelle ressource id={} kind={} parent={} par user={} statut={}",
                saved.getId(), isFolder ? "FOLDER" : "FILE", dto.getParentId(), authorId, initialStatus);

        if (!isAdmin) {
            notifyAdminsNewSubmission(saved, author);
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public ResourceResponse process(Long id, ProcessResourceRequest dto, Long adminId) {
        if (dto.getStatus() == ResourceStatus.PENDING) {
            throw new BusinessException("Le statut PENDING n'est pas autorise lors du traitement");
        }
        if (dto.getStatus() != ResourceStatus.APPROVED && dto.getStatus() != ResourceStatus.REJECTED) {
            throw new BusinessException("Statut invalide: seuls APPROVED et REJECTED sont acceptes");
        }

        ResourcePublication resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ressource introuvable: id=" + id));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin introuvable: id=" + adminId));

        resource.setStatus(dto.getStatus());
        resource.setAdminNote(dto.getAdminNote());
        resource.setProcessedBy(admin);
        resource.setProcessedAt(LocalDateTime.now());
        ResourcePublication saved = resourceRepository.save(resource);

        notifyAuthorProcessed(saved);

        return toResponse(saved);
    }

    private void notifyAdminsNewSubmission(ResourcePublication resource, User author) {
        List<User> admins = userRepository.findByRoles(List.of(UserRole.ADMIN));
        String authorLabel = author.getFullName();
        for (User admin : admins) {
            try {
                notificationService.notify(
                        admin.getId(),
                        NotificationType.RESOURCE_SUBMITTED,
                        "Nouvelle ressource a valider",
                        authorLabel + " a soumis \"" + resource.getTitle() + "\". Merci de l'examiner.",
                        "/admin/resources?reviewId=" + resource.getId());
            } catch (Exception e) {
                log.warn("Notification admin id={} impossible: {}", admin.getId(), e.getMessage());
            }
        }
    }

    private void notifyAuthorProcessed(ResourcePublication resource) {
        User author = resource.getAuthor();
        if (author == null) return;

        boolean approved = resource.getStatus() == ResourceStatus.APPROVED;
        try {
            notificationService.notify(
                    author.getId(),
                    approved ? NotificationType.RESOURCE_APPROVED : NotificationType.RESOURCE_REJECTED,
                    approved ? "Ressource publiee" : "Ressource refusee",
                    approved
                            ? "Votre ressource \"" + resource.getTitle() + "\" est maintenant visible par tous."
                            : "Votre ressource \"" + resource.getTitle() + "\" n'a pas ete publiee."
                                    + (resource.getAdminNote() != null ? " Motif: " + resource.getAdminNote() : ""),
                    "/user/resources");
        } catch (Exception e) {
            log.warn("Notification auteur id={} impossible: {}", author.getId(), e.getMessage());
        }
    }

    private ResourceResponse toResponse(ResourcePublication r) {
        User author = r.getAuthor();
        User processedBy = r.getProcessedBy();
        boolean isFolder = (r.getDocumentUrl() == null || r.getDocumentUrl().isBlank())
                && r.getParentId() == null;

        // Pour un dossier, l'itemCount affiché = nb d'enfants approuvés (calculé)
        Integer effectiveItemCount = isFolder
                ? (int) resourceRepository.countByParentIdAndStatus(r.getId(), ResourceStatus.APPROVED)
                : r.getItemCount();

        return ResourceResponse.builder()
                .id(r.getId())
                .title(r.getTitle())
                .description(r.getDescription())
                // Pour un dossier, on renvoie null côté API (plus simple à tester côté frontend)
                .documentUrl(isFolder ? null : r.getDocumentUrl())
                .coverImageUrl(r.getCoverImageUrl())
                .itemCount(effectiveItemCount)
                .status(r.getStatus())
                .adminNote(r.getAdminNote())
                .authorName(author != null ? author.getFullName() : null)
                .authorEmail(author != null ? author.getEmail() : null)
                .authorRole(author != null && author.getRole() != null ? author.getRole().name() : null)
                .processedByName(processedBy != null ? processedBy.getFullName() : null)
                .processedAt(r.getProcessedAt())
                .createdAt(r.getCreatedAt())
                .parentId(r.getParentId())
                .isFolder(isFolder)
                .build();
    }

    @Override
    @Transactional
    public ResourceResponse update(Long id, UpdateResourceRequest dto) {
        ResourcePublication resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ressource introuvable: id=" + id));
        resource.setTitle(dto.getTitle());
        resource.setDescription(dto.getDescription());
        resource.setDocumentUrl(dto.getDocumentUrl());
        resource.setCoverImageUrl(dto.getCoverImageUrl());
        if (dto.getItemCount() != null) resource.setItemCount(dto.getItemCount());
        ResourcePublication saved = resourceRepository.save(resource);
        log.info("Ressource id={} mise a jour par admin", id);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id, Long requesterId) {
        ResourcePublication resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ressource introuvable: id=" + id));
        if (!resource.getAuthor().getId().equals(requesterId)) {
            throw new BusinessException("Vous ne pouvez supprimer que vos propres ressources");
        }
        if (resource.getStatus() != ResourceStatus.PENDING) {
            throw new BusinessException("Seules les ressources en attente peuvent etre supprimees");
        }
        resourceRepository.delete(resource);
        log.info("Ressource id={} supprimee par user={}", id, requesterId);
    }

    @Override
    @Transactional
    public void adminDelete(Long id) {
        ResourcePublication resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ressource introuvable: id=" + id));
        resourceRepository.delete(resource);
        log.info("Ressource id={} supprimee par admin", id);
    }
}
