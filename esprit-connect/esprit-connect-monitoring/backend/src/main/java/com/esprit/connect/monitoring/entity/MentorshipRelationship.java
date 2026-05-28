package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.RelationshipStatus;
import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "mentorship_relationships")
public class MentorshipRelationship extends TraceableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false, unique = true)
    private MentorshipRequest request;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mentor_profile_id", nullable = false)
    private MentorProfile mentorProfile;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mentee_id", nullable = false)
    private AppUser mentee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RelationshipStatus status = RelationshipStatus.ACTIVE;

    @Column(nullable = false)
    private LocalDate startDate = LocalDate.now();

    private LocalDate endDate;

    @Column(length = 1200)
    private String notes;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public MentorshipRequest getRequest() { return request; }
    public void setRequest(MentorshipRequest request) { this.request = request; }
    public MentorProfile getMentorProfile() { return mentorProfile; }
    public void setMentorProfile(MentorProfile mentorProfile) { this.mentorProfile = mentorProfile; }
    public AppUser getMentee() { return mentee; }
    public void setMentee(AppUser mentee) { this.mentee = mentee; }
    public RelationshipStatus getStatus() { return status; }
    public void setStatus(RelationshipStatus status) { this.status = status; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
