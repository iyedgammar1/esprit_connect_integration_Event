package com.esprit.connect.monitoring.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "direct_messages", indexes = {
        @Index(name = "idx_direct_message_conversation", columnList = "conversation_id"),
        @Index(name = "idx_direct_message_sender", columnList = "sender_id"),
        @Index(name = "idx_direct_message_recipient", columnList = "recipient_id")
})
public class DirectMessage extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversation_id", nullable = false)
    private DirectConversation conversation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private AppUser sender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipient_id", nullable = false)
    private AppUser recipient;

    @Column(nullable = false, length = 4000)
    private String body;

    @Column(length = 260)
    private String attachmentName;

    @Column(length = 120)
    private String attachmentContentType;

    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] attachmentData;

    @Column(length = 500)
    private String attachmentStoragePath;

    private Long attachmentSizeBytes;

    private LocalDateTime readAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public DirectConversation getConversation() { return conversation; }
    public void setConversation(DirectConversation conversation) { this.conversation = conversation; }
    public AppUser getSender() { return sender; }
    public void setSender(AppUser sender) { this.sender = sender; }
    public AppUser getRecipient() { return recipient; }
    public void setRecipient(AppUser recipient) { this.recipient = recipient; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public String getAttachmentName() { return attachmentName; }
    public void setAttachmentName(String attachmentName) { this.attachmentName = attachmentName; }
    public String getAttachmentContentType() { return attachmentContentType; }
    public void setAttachmentContentType(String attachmentContentType) { this.attachmentContentType = attachmentContentType; }
    public byte[] getAttachmentData() { return attachmentData; }
    public void setAttachmentData(byte[] attachmentData) { this.attachmentData = attachmentData; }
    public String getAttachmentStoragePath() { return attachmentStoragePath; }
    public void setAttachmentStoragePath(String attachmentStoragePath) { this.attachmentStoragePath = attachmentStoragePath; }
    public Long getAttachmentSizeBytes() { return attachmentSizeBytes; }
    public void setAttachmentSizeBytes(Long attachmentSizeBytes) { this.attachmentSizeBytes = attachmentSizeBytes; }
    public LocalDateTime getReadAt() { return readAt; }
    public void setReadAt(LocalDateTime readAt) { this.readAt = readAt; }
}
