package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.ScheduleInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScheduleInvitationRepository extends JpaRepository<ScheduleInvitation, Long> {
    List<ScheduleInvitation> findBySenderIdOrderByFromDateTimeDesc(Long senderId);
    List<ScheduleInvitation> findByRecipientIdOrderByFromDateTimeDesc(Long recipientId);
}
