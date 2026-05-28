package com.espritconnect.modules.admin.service;

import com.espritconnect.modules.admin.dto.response.AuditLogResponse;
import com.espritconnect.modules.admin.entity.enums.AuditAction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface AuditLogService {

    void log(Long actorId, AuditAction action, String entityType, Long entityId, String details, String ipAddress);

    Page<AuditLogResponse> getAllLogs(Pageable pageable);

    Page<AuditLogResponse> getLogsByActor(Long actorId, Pageable pageable);

    List<AuditLogResponse> getLogsByEntity(String entityType, Long entityId);
}
