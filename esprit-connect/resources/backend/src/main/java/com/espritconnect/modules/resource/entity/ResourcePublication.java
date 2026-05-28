package com.espritconnect.modules.resource.entity;

import com.espritconnect.modules.auth.entity.User;
import com.espritconnect.modules.resource.entity.enums.ResourceStatus;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "resource_publications", indexes = {
        @Index(name = "idx_resource_status", columnList = "status"),
        @Index(name = "idx_resource_author", columnList = "author_id"),
        @Index(name = "idx_resource_parent", columnList = "parent_id")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResourcePublication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    /**
     * URL du document (fichier hébergé ou lien externe).
     * NULL pour un dossier parent (qui ne porte que le titre + couverture).
     */
    @Column(name = "document_url", length = 1000)
    private String documentUrl;

    /** Identifiant du dossier parent ; NULL pour une racine (dossier de premier niveau). */
    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "cover_image_url", length = 1000)
    private String coverImageUrl;

    @Column(name = "item_count")
    @Builder.Default
    private Integer itemCount = 1;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ResourceStatus status = ResourceStatus.PENDING;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "processed_by")
    private User processedBy;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @Column(name = "admin_note", columnDefinition = "TEXT")
    private String adminNote;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
