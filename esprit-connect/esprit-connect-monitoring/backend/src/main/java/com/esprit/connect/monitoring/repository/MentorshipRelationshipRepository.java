package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.MentorshipRelationship;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MentorshipRelationshipRepository extends JpaRepository<MentorshipRelationship, Long> {
    Optional<MentorshipRelationship> findByRequestId(Long requestId);
    boolean existsByRequestId(Long requestId);
    List<MentorshipRelationship> findByMenteeId(Long menteeId);
    List<MentorshipRelationship> findByMentorProfile_User_Id(Long mentorUserId);
}
