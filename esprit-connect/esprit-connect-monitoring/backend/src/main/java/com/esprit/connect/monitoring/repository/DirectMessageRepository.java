package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.DirectMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DirectMessageRepository extends JpaRepository<DirectMessage, Long> {
    List<DirectMessage> findByConversationIdOrderByCreatedAtAsc(Long conversationId);
    List<DirectMessage> findByConversationIdOrderByCreatedAtDesc(Long conversationId, Pageable pageable);
    Optional<DirectMessage> findFirstByConversationIdOrderByCreatedAtDesc(Long conversationId);
    Optional<DirectMessage> findFirstByConversationIdAndIdNotOrderByCreatedAtDesc(Long conversationId, Long excludedMessageId);
    long countByConversationIdAndRecipientIdAndReadAtIsNull(Long conversationId, Long recipientId);
}
