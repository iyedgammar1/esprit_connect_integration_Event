package com.esprit.connect.monitoring.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(
        name = "matching_scores",
        uniqueConstraints = @UniqueConstraint(name = "uk_matching_user_profile", columnNames = {"user_id", "mentor_profile_id"}),
        indexes = {
                @Index(name = "idx_matching_user", columnList = "user_id"),
                @Index(name = "idx_matching_profile", columnList = "mentor_profile_id")
        }
)
public class MatchingScore extends TraceableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mentor_profile_id", nullable = false)
    private MentorProfile mentorProfile;

    @Column(nullable = false)
    private Integer score;

    @Column(nullable = false)
    private boolean recommended = true;

    @Column(nullable = false)
    private LocalDateTime calculatedAt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "matching_score_reasons", joinColumns = @JoinColumn(name = "matching_score_id"))
    @Column(name = "reason", length = 300)
    private Set<String> reasons = new LinkedHashSet<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getUser() { return user; }
    public void setUser(AppUser user) { this.user = user; }
    public MentorProfile getMentorProfile() { return mentorProfile; }
    public void setMentorProfile(MentorProfile mentorProfile) { this.mentorProfile = mentorProfile; }
    public Integer getScore() { return score; }
    public void setScore(Integer score) { this.score = score; }
    public boolean isRecommended() { return recommended; }
    public void setRecommended(boolean recommended) { this.recommended = recommended; }
    public LocalDateTime getCalculatedAt() { return calculatedAt; }
    public void setCalculatedAt(LocalDateTime calculatedAt) { this.calculatedAt = calculatedAt; }
    public Set<String> getReasons() { return reasons; }
    public void setReasons(Set<String> reasons) { this.reasons = reasons; }
}
