package com.esprit.connect.monitoring.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(
        name = "direct_conversations",
        indexes = {
                @Index(name = "idx_conversation_participant_one", columnList = "participant_one_id"),
                @Index(name = "idx_conversation_participant_two", columnList = "participant_two_id")
        }
)
public class DirectConversation extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_one_id", nullable = false)
    private AppUser participantOne;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_two_id", nullable = false)
    private AppUser participantTwo;

    @Column(nullable = false)
    private LocalDateTime lastMessageAt;

    @OneToMany(mappedBy = "conversation", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private Set<DirectMessage> messages = new LinkedHashSet<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getParticipantOne() { return participantOne; }
    public void setParticipantOne(AppUser participantOne) { this.participantOne = participantOne; }
    public AppUser getParticipantTwo() { return participantTwo; }
    public void setParticipantTwo(AppUser participantTwo) { this.participantTwo = participantTwo; }
    public LocalDateTime getLastMessageAt() { return lastMessageAt; }
    public void setLastMessageAt(LocalDateTime lastMessageAt) { this.lastMessageAt = lastMessageAt; }
    public Set<DirectMessage> getMessages() { return messages; }
    public void setMessages(Set<DirectMessage> messages) { this.messages = messages; }
}
