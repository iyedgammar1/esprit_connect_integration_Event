package com.esprit.connect.monitoring.service.impl;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import com.esprit.connect.monitoring.common.exception.ResourceNotFoundException;
import com.esprit.connect.monitoring.dto.DirectConversationResponse;
import com.esprit.connect.monitoring.dto.DirectMessageRequest;
import com.esprit.connect.monitoring.dto.DirectMessageResponse;
import com.esprit.connect.monitoring.dto.DirectMessageUpdateRequest;
import com.esprit.connect.monitoring.dto.MessageModerationRequest;
import com.esprit.connect.monitoring.dto.MessageModerationResponse;
import com.esprit.connect.monitoring.dto.UserInteractionRequest;
import com.esprit.connect.monitoring.entity.AppUser;
import com.esprit.connect.monitoring.entity.DirectConversation;
import com.esprit.connect.monitoring.entity.DirectMessage;
import com.esprit.connect.monitoring.enums.InteractionType;
import com.esprit.connect.monitoring.mapper.DirectMessageMapper;
import com.esprit.connect.monitoring.repository.AppUserRepository;
import com.esprit.connect.monitoring.repository.DirectConversationRepository;
import com.esprit.connect.monitoring.repository.DirectMessageRepository;
import com.esprit.connect.monitoring.service.AttachmentStorageService;
import com.esprit.connect.monitoring.service.AttachmentStorageService.StoredAttachment;
import com.esprit.connect.monitoring.service.CurrentUserService;
import com.esprit.connect.monitoring.service.DirectMessageService;
import com.esprit.connect.monitoring.service.StudentAiAssistantService;
import com.esprit.connect.monitoring.service.UserInteractionService;
import com.esprit.connect.monitoring.common.util.PaginationUtils;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@Transactional
public class DirectMessageServiceImpl implements DirectMessageService {
    private final DirectConversationRepository conversationRepository;
    private final DirectMessageRepository messageRepository;
    private final AppUserRepository appUserRepository;
    private final CurrentUserService currentUserService;
    private final UserInteractionService userInteractionService;
    private final DirectMessageMapper directMessageMapper;
    private final AttachmentStorageService attachmentStorageService;
    private final StudentAiAssistantService studentAiAssistantService;

    public DirectMessageServiceImpl(DirectConversationRepository conversationRepository,
                                    DirectMessageRepository messageRepository,
                                    AppUserRepository appUserRepository,
                                    CurrentUserService currentUserService,
                                    UserInteractionService userInteractionService,
                                    DirectMessageMapper directMessageMapper,
                                    AttachmentStorageService attachmentStorageService,
                                    StudentAiAssistantService studentAiAssistantService) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.appUserRepository = appUserRepository;
        this.currentUserService = currentUserService;
        this.userInteractionService = userInteractionService;
        this.directMessageMapper = directMessageMapper;
        this.attachmentStorageService = attachmentStorageService;
        this.studentAiAssistantService = studentAiAssistantService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DirectConversationResponse> findConversations() {
        return findConversations(0, 50);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DirectConversationResponse> findConversations(int page, int size) {
        AppUser current = currentUserService.getCurrentUser();
        return conversationRepository.findForUser(current.getId(), PaginationUtils.page(page, size)).stream()
                .map(conversation -> {
                    DirectMessage last = messageRepository.findFirstByConversationIdOrderByCreatedAtDesc(conversation.getId())
                            .orElse(null);
                    long unreadCount = messageRepository.countByConversationIdAndRecipientIdAndReadAtIsNull(conversation.getId(), current.getId());
                    return directMessageMapper.toConversationResponse(conversation, current, last, unreadCount);
                })
                .toList();
    }

    @Override
    public List<DirectMessageResponse> findMessagesWithContact(Long contactUserId) {
        return findMessagesWithContact(contactUserId, 0, 50);
    }

    @Override
    public List<DirectMessageResponse> findMessagesWithContact(Long contactUserId, int page, int size) {
        AppUser current = currentUserService.getCurrentUser();
        DirectConversation conversation = conversationRepository.findBetween(current.getId(), contactUserId)
                .orElse(null);
        if (conversation == null) {
            return List.of();
        }
        List<DirectMessage> messages = new ArrayList<>(
                messageRepository.findByConversationIdOrderByCreatedAtDesc(conversation.getId(), PaginationUtils.page(page, size))
        );
        Collections.reverse(messages);
        LocalDateTime now = LocalDateTime.now();
        messages.stream()
                .filter(message -> message.getRecipient().getId().equals(current.getId()) && message.getReadAt() == null)
                .forEach(message -> message.setReadAt(now));
        return messages.stream()
                .map(directMessageMapper::toMessageResponse)
                .toList();
    }

    @Override
    public DirectMessageResponse send(DirectMessageRequest request) {
        if (!StringUtils.hasText(request.body()) && !StringUtils.hasText(request.attachmentName()) && !StringUtils.hasText(request.attachmentDataBase64())) {
            throw new BadRequestException("Le message ou la piece jointe est obligatoire.");
        }
        if (StringUtils.hasText(request.attachmentName()) && !StringUtils.hasText(request.attachmentDataBase64())) {
            throw new BadRequestException("Le contenu de la piece jointe est obligatoire.");
        }
        AppUser sender = currentUserService.getCurrentUser();
        AppUser recipient = appUserRepository.findById(request.recipientId())
                .orElseThrow(() -> new ResourceNotFoundException("Destinataire introuvable avec id " + request.recipientId()));
        if (sender.getId().equals(recipient.getId())) {
            throw new BadRequestException("Impossible d'envoyer un message a soi-meme.");
        }
        rejectUnsafeMessage(request.body());
        byte[] attachmentBytes = attachmentStorageService.decodeAndValidate(
                request.attachmentDataBase64(),
                request.attachmentContentType()
        );

        DirectConversation conversation = conversationRepository.findBetween(sender.getId(), recipient.getId())
                .orElseGet(() -> createConversation(sender, recipient));

        DirectMessage message = new DirectMessage();
        message.setConversation(conversation);
        message.setSender(sender);
        message.setRecipient(recipient);
        message.setBody(StringUtils.hasText(request.body()) ? request.body().trim() : "");
        message.setAttachmentName(StringUtils.hasText(request.attachmentName()) ? request.attachmentName().trim() : null);
        message.setAttachmentContentType(StringUtils.hasText(request.attachmentContentType()) ? request.attachmentContentType().trim() : null);
        conversation.setLastMessageAt(LocalDateTime.now());
        conversationRepository.save(conversation);
        DirectMessage saved = messageRepository.save(message);
        StoredAttachment stored = attachmentStorageService.store(
                saved.getId(),
                saved.getAttachmentName(),
                saved.getAttachmentContentType(),
                attachmentBytes
        );
        if (stored != null) {
            saved.setAttachmentName(stored.fileName());
            saved.setAttachmentContentType(stored.contentType());
            saved.setAttachmentStoragePath(stored.storagePath());
            saved.setAttachmentSizeBytes(stored.sizeBytes());
            saved = messageRepository.save(saved);
        }

        userInteractionService.record(new UserInteractionRequest(
                recipient.getId(),
                null,
                InteractionType.DIRECT_MESSAGE_SENT,
                "Direct message sent to " + recipient.getFullName(),
                saved.getBody()
        ));
        return directMessageMapper.toMessageResponse(saved);
    }

    @Override
    public DirectMessageResponse update(Long id, DirectMessageUpdateRequest request) {
        DirectMessage message = getOwnedMessage(id);
        message.setBody(request.body().trim());
        return directMessageMapper.toMessageResponse(messageRepository.save(message));
    }

    @Override
    public void delete(Long id) {
        DirectMessage message = getOwnedMessage(id);
        DirectConversation conversation = message.getConversation();
        messageRepository.delete(message);
        messageRepository.findFirstByConversationIdAndIdNotOrderByCreatedAtDesc(conversation.getId(), id)
                .ifPresentOrElse(
                        last -> conversation.setLastMessageAt(last.getCreatedAt()),
                        () -> conversation.setLastMessageAt(conversation.getCreatedAt())
                );
        conversationRepository.save(conversation);
    }

    @Override
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> downloadAttachment(Long id) {
        AppUser current = currentUserService.getCurrentUser();
        DirectMessage message = messageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Message introuvable avec id " + id));
        if (!isParticipant(message, current.getId())) {
            throw new ResourceNotFoundException("Message introuvable avec id " + id);
        }
        Resource resource;
        if (StringUtils.hasText(message.getAttachmentStoragePath())) {
            resource = attachmentStorageService.load(message.getAttachmentStoragePath());
        } else if (message.getAttachmentData() != null) {
            resource = new ByteArrayResource(message.getAttachmentData());
        } else {
            throw new ResourceNotFoundException("Piece jointe introuvable pour le message " + id);
        }
        String fileName = StringUtils.hasText(message.getAttachmentName()) ? message.getAttachmentName() : "attachment";
        String contentType = StringUtils.hasText(message.getAttachmentContentType())
                ? message.getAttachmentContentType()
                : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(fileName).build().toString())
                .body(resource);
    }

    private DirectMessage getOwnedMessage(Long id) {
        AppUser current = currentUserService.getCurrentUser();
        DirectMessage message = messageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Message introuvable avec id " + id));
        if (!message.getSender().getId().equals(current.getId())) {
            throw new ResourceNotFoundException("Message introuvable avec id " + id);
        }
        return message;
    }

    private boolean isParticipant(DirectMessage message, Long userId) {
        return message.getSender().getId().equals(userId) || message.getRecipient().getId().equals(userId);
    }

    private void rejectUnsafeMessage(String body) {
        if (!StringUtils.hasText(body)) {
            return;
        }
        MessageModerationResponse moderation = studentAiAssistantService.moderate(
                new MessageModerationRequest(body, "DIRECT_MESSAGE")
        );
        if (!moderation.safeToSend()) {
            String warning = moderation.warnings().isEmpty()
                    ? "Message bloque par la detection de contenu sensible."
                    : moderation.warnings().get(0);
            throw new BadRequestException(warning);
        }
    }

    private DirectConversation createConversation(AppUser first, AppUser second) {
        DirectConversation conversation = new DirectConversation();
        if (first.getId() < second.getId()) {
            conversation.setParticipantOne(first);
            conversation.setParticipantTwo(second);
        } else {
            conversation.setParticipantOne(second);
            conversation.setParticipantTwo(first);
        }
        conversation.setLastMessageAt(LocalDateTime.now());
        return conversationRepository.save(conversation);
    }
}
