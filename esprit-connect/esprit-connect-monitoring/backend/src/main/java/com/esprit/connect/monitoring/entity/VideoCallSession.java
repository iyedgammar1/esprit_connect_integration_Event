package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.VideoCallStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "video_call_sessions", indexes = {
        @Index(name = "idx_video_call_initiator", columnList = "initiator_id"),
        @Index(name = "idx_video_call_recipient", columnList = "recipient_id"),
        @Index(name = "idx_video_call_mentor_profile", columnList = "mentor_profile_id")
})
public class VideoCallSession extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "initiator_id", nullable = false)
    private AppUser initiator;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_id", nullable = false)
    private AppUser recipient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mentor_profile_id")
    private MentorProfile mentorProfile;

    @Column(nullable = false, length = 120)
    private String meetingId;

    @Column(length = 120)
    private String displayName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private VideoCallStatus status = VideoCallStatus.REQUESTED;

    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private Integer durationSeconds;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getInitiator() { return initiator; }
    public void setInitiator(AppUser initiator) { this.initiator = initiator; }
    public AppUser getRecipient() { return recipient; }
    public void setRecipient(AppUser recipient) { this.recipient = recipient; }
    public MentorProfile getMentorProfile() { return mentorProfile; }
    public void setMentorProfile(MentorProfile mentorProfile) { this.mentorProfile = mentorProfile; }
    public String getMeetingId() { return meetingId; }
    public void setMeetingId(String meetingId) { this.meetingId = meetingId; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public VideoCallStatus getStatus() { return status; }
    public void setStatus(VideoCallStatus status) { this.status = status; }
    public LocalDateTime getStartedAt() { return startedAt; }
    public void setStartedAt(LocalDateTime startedAt) { this.startedAt = startedAt; }
    public LocalDateTime getEndedAt() { return endedAt; }
    public void setEndedAt(LocalDateTime endedAt) { this.endedAt = endedAt; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
}
