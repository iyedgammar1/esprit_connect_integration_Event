package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.InteractionType;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_interactions", indexes = {
        @Index(name = "idx_interaction_actor", columnList = "actor_id"),
        @Index(name = "idx_interaction_target_user", columnList = "target_user_id"),
        @Index(name = "idx_interaction_type", columnList = "type")
})
public class UserInteraction extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "actor_id", nullable = false)
    private AppUser actor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_user_id")
    private AppUser targetUser;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_mentor_profile_id")
    private MentorProfile targetMentorProfile;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 60)
    private InteractionType type;

    @Column(nullable = false, length = 300)
    private String summary;

    @Column(length = 2000)
    private String metadata;

    @Column(nullable = false)
    private LocalDateTime occurredAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getActor() { return actor; }
    public void setActor(AppUser actor) { this.actor = actor; }
    public AppUser getTargetUser() { return targetUser; }
    public void setTargetUser(AppUser targetUser) { this.targetUser = targetUser; }
    public MentorProfile getTargetMentorProfile() { return targetMentorProfile; }
    public void setTargetMentorProfile(MentorProfile targetMentorProfile) { this.targetMentorProfile = targetMentorProfile; }
    public InteractionType getType() { return type; }
    public void setType(InteractionType type) { this.type = type; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getMetadata() { return metadata; }
    public void setMetadata(String metadata) { this.metadata = metadata; }
    public LocalDateTime getOccurredAt() { return occurredAt; }
    public void setOccurredAt(LocalDateTime occurredAt) { this.occurredAt = occurredAt; }
}
