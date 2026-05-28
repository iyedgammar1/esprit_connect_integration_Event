package com.esprit.connect.monitoring.mapper;

import com.esprit.connect.monitoring.dto.DirectConversationResponse;
import com.esprit.connect.monitoring.dto.DirectMessageResponse;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.DirectConversation;
import com.esprit.connect.monitoring.entity.DirectMessage;
import org.springframework.stereotype.Component;

import java.util.Base64;

@Component
public class DirectMessageMapper {
    private final AppUserMapper appUserMapper;

    public DirectMessageMapper(AppUserMapper appUserMapper) {
        this.appUserMapper = appUserMapper;
    }

    public DirectMessageResponse toMessageResponse(DirectMessage message) {
        if (message == null) {
            return null;
        }
        return new DirectMessageResponse(
                message.getId(),
                message.getConversation().getId(),
                appUserMapper.toSummary(message.getSender()),
                appUserMapper.toSummary(message.getRecipient()),
                message.getBody(),
                message.getAttachmentName(),
                message.getAttachmentContentType(),
                message.getAttachmentData() == null ? null : Base64.getEncoder().encodeToString(message.getAttachmentData()),
                hasStoredAttachment(message) ? "/api/monitoring/direct-messages/" + message.getId() + "/attachment" : null,
                message.getAttachmentSizeBytes(),
                message.getReadAt(),
                message.getCreatedAt(),
                message.getUpdatedAt()
        );
    }

    private boolean hasStoredAttachment(DirectMessage message) {
        return message.getAttachmentStoragePath() != null && !message.getAttachmentStoragePath().isBlank();
    }

    public DirectConversationResponse toConversationResponse(DirectConversation conversation,
                                                            AppUser currentUser,
                                                            DirectMessage lastMessage,
                                                            long unreadCount) {
        AppUser contact = conversation.getParticipantOne().getId().equals(currentUser.getId())
                ? conversation.getParticipantTwo()
                : conversation.getParticipantOne();
        return new DirectConversationResponse(
                conversation.getId(),
                appUserMapper.toSummary(contact),
                toMessageResponse(lastMessage),
                unreadCount,
                conversation.getLastMessageAt(),
                conversation.getCreatedAt(),
                conversation.getUpdatedAt()
        );
    }
}
