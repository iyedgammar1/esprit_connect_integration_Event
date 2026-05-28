package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.FollowRequestStatus;
import com.esprit.connect.monitoring.enums.NotificationStatus;
import com.esprit.connect.monitoring.enums.NotificationType;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity(name = "MentoringNotification")
@Table(name = "mentoring_notifications", indexes = {
        @Index(name = "idx_mentoring_notification_receiver_status", columnList = "receiver_user_id,status"),
        @Index(name = "idx_mentoring_notification_created_at", columnList = "created_at")
})
public class Notification extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationType type;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_user_id", nullable = false)
    private AppUser sender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receiver_user_id", nullable = false)
    private AppUser receiver;

    @Column(length = 160)
    private String senderName;

    @Column(length = 160)
    private String receiverName;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(nullable = false, length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationStatus status = NotificationStatus.UNREAD;

    @Column(length = 500)
    private String actionUrl;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String metadata;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private FollowRequestStatus followRequestStatus;

    private LocalDateTime readAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public NotificationType getType() { return type; }
    public void setType(NotificationType type) { this.type = type; }
    public AppUser getSender() { return sender; }
    public void setSender(AppUser sender) { this.sender = sender; }
    public AppUser getReceiver() { return receiver; }
    public void setReceiver(AppUser receiver) { this.receiver = receiver; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public NotificationStatus getStatus() { return status; }
    public void setStatus(NotificationStatus status) { this.status = status; }
    public String getActionUrl() { return actionUrl; }
    public void setActionUrl(String actionUrl) { this.actionUrl = actionUrl; }
    public String getMetadata() { return metadata; }
    public void setMetadata(String metadata) { this.metadata = metadata; }
    public FollowRequestStatus getFollowRequestStatus() { return followRequestStatus; }
    public void setFollowRequestStatus(FollowRequestStatus followRequestStatus) { this.followRequestStatus = followRequestStatus; }
    public LocalDateTime getReadAt() { return readAt; }
    public void setReadAt(LocalDateTime readAt) { this.readAt = readAt; }
}
