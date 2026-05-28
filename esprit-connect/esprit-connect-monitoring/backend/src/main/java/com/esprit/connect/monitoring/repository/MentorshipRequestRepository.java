package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.MentorshipRequest;
import com.esprit.connect.monitoring.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MentorshipRequestRepository extends JpaRepository<MentorshipRequest, Long> {
    List<MentorshipRequest> findByRequesterId(Long requesterId);
    List<MentorshipRequest> findByMentorProfile_User_Id(Long mentorUserId);
    Optional<MentorshipRequest> findFirstByRequesterIdAndMentorProfileId(Long requesterId, Long mentorProfileId);
    long countByStatus(RequestStatus status);
}
