package com.espritconnect.modules.admin.service;

import com.espritconnect.modules.admin.dto.response.AuditLogResponse;
import com.espritconnect.modules.admin.entity.AuditLog;
import com.espritconnect.modules.admin.entity.enums.AuditAction;
import com.espritconnect.modules.admin.repository.AuditLogRepository;
import com.espritconnect.modules.auth.entity.User;
import com.espritconnect.modules.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public void log(Long actorId, AuditAction action, String entityType, Long entityId, String details, String ipAddress) {
        User actor = actorId == null ? null : userRepository.findById(actorId).orElse(null);
        AuditLog entry = AuditLog.builder()
                .actor(actor)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .ipAddress(ipAddress)
                .build();
        auditLogRepository.save(entry);
        log.debug("Audit log written: actor={} action={} entity={}#{}", actorId, action, entityType, entityId);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAllLogs(Pageable pageable) {
        return auditLogRepository.findAllByOrderByTimestampDesc(pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getLogsByActor(Long actorId, Pageable pageable) {
        return auditLogRepository.findByActorId(actorId, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> getLogsByEntity(String entityType, Long entityId) {
        return auditLogRepository.findByEntityTypeAndEntityId(entityType, entityId)
                .stream().map(this::toResponse).toList();
    }

    private AuditLogResponse toResponse(AuditLog a) {
        User actor = a.getActor();
        return AuditLogResponse.builder()
                .id(a.getId())
                .action(a.getAction())
                .entityType(a.getEntityType())
                .entityId(a.getEntityId())
                .details(a.getDetails())
                .ipAddress(a.getIpAddress())
                .timestamp(a.getTimestamp())
                .actorName(actor == null ? null : actor.getFullName())
                .actorEmail(actor == null ? null : actor.getEmail())
                .build();
    }
}
