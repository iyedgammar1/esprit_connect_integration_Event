package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.MeetingType;
import com.esprit.connect.monitoring.enums.ScheduleInvitationStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "schedule_invitations", indexes = {
        @Index(name = "idx_schedule_sender", columnList = "sender_id"),
        @Index(name = "idx_schedule_recipient", columnList = "recipient_id"),
        @Index(name = "idx_schedule_mentor_profile", columnList = "mentor_profile_id")
})
public class ScheduleInvitation extends TraceableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private AppUser sender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_id", nullable = false)
    private AppUser recipient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mentor_profile_id")
    private MentorProfile mentorProfile;

    @Column(name = "from_date_time", nullable = false)
    private LocalDateTime fromDateTime;

    @Column(name = "to_date_time", nullable = false)
    private LocalDateTime toDateTime;

    @Column(nullable = false, length = 80)
    private String timezone;

    @Enumerated(EnumType.STRING)
    @Column(name = "meeting_type", nullable = false, length = 30)
    private MeetingType meetingType = MeetingType.ESPRIT_VIDEO_CHAT;

    @Column(length = 250)
    private String topic;

    @Column(name = "body_html", columnDefinition = "TEXT")
    private String bodyHtml;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ScheduleInvitationStatus status = ScheduleInvitationStatus.PENDING;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getSender() { return sender; }
    public void setSender(AppUser sender) { this.sender = sender; }
    public AppUser getRecipient() { return recipient; }
    public void setRecipient(AppUser recipient) { this.recipient = recipient; }
    public MentorProfile getMentorProfile() { return mentorProfile; }
    public void setMentorProfile(MentorProfile mentorProfile) { this.mentorProfile = mentorProfile; }
    public LocalDateTime getFromDateTime() { return fromDateTime; }
    public void setFromDateTime(LocalDateTime fromDateTime) { this.fromDateTime = fromDateTime; }
    public LocalDateTime getToDateTime() { return toDateTime; }
    public void setToDateTime(LocalDateTime toDateTime) { this.toDateTime = toDateTime; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public MeetingType getMeetingType() { return meetingType; }
    public void setMeetingType(MeetingType meetingType) { this.meetingType = meetingType; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getBodyHtml() { return bodyHtml; }
    public void setBodyHtml(String bodyHtml) { this.bodyHtml = bodyHtml; }
    public ScheduleInvitationStatus getStatus() { return status; }
    public void setStatus(ScheduleInvitationStatus status) { this.status = status; }
}
