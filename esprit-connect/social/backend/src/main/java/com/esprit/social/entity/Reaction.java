package com.esprit.social.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Reaction – réaction d'un utilisateur sur un post (LIKE, LOVE, HAHA, WOW, SAD, ANGRY).
 *
 * Contrainte unique (user_id, post_id) : un utilisateur ne peut réagir qu'une fois par post.
 * Le service gère le "toggle" : si la même réaction → supprime ; si différente → met à jour.
 */
@Entity
@Table(name = "reactions",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_reaction_user_post",
                columnNames = {"user_id", "post_id"}
        ))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Reaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "post_id", nullable = false)
    private Post post;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReactionType type;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
    }

    public enum ReactionType {
        LIKE, LOVE, HAHA, WOW, SAD, ANGRY, CONGRATS, SUPPORT
    }
}
