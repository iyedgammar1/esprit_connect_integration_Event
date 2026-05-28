package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.VideoCallSession;
import com.esprit.connect.monitoring.enums.VideoCallStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface VideoCallSessionRepository extends JpaRepository<VideoCallSession, Long> {
    @Query("""
            select c from VideoCallSession c
            where (c.initiator.id = :firstUserId and c.recipient.id = :secondUserId)
               or (c.initiator.id = :secondUserId and c.recipient.id = :firstUserId)
            order by coalesce(c.endedAt, c.startedAt, c.createdAt) desc
            """)
    List<VideoCallSession> findBetween(@Param("firstUserId") Long firstUserId, @Param("secondUserId") Long secondUserId);

    @Query("""
            select c from VideoCallSession c
            where (c.initiator.id = :firstUserId and c.recipient.id = :secondUserId)
               or (c.initiator.id = :secondUserId and c.recipient.id = :firstUserId)
            order by coalesce(c.endedAt, c.startedAt, c.createdAt) desc
            """)
    List<VideoCallSession> findBetween(@Param("firstUserId") Long firstUserId, @Param("secondUserId") Long secondUserId, Pageable pageable);

    @Query("""
            select c from VideoCallSession c
            where c.initiator.id = :userId or c.recipient.id = :userId
            order by coalesce(c.endedAt, c.startedAt, c.createdAt) desc
            """)
    List<VideoCallSession> findForUser(@Param("userId") Long userId);

    @Query("""
            select c from VideoCallSession c
            where c.initiator.id = :userId or c.recipient.id = :userId
            order by coalesce(c.endedAt, c.startedAt, c.createdAt) desc
            """)
    List<VideoCallSession> findForUser(@Param("userId") Long userId, Pageable pageable);

    @Query("""
            select c from VideoCallSession c
            where ((c.initiator.id = :firstUserId and c.recipient.id = :secondUserId)
               or (c.initiator.id = :secondUserId and c.recipient.id = :firstUserId))
              and c.status in :statuses
            """)
    List<VideoCallSession> findActiveBetween(@Param("firstUserId") Long firstUserId,
                                             @Param("secondUserId") Long secondUserId,
                                             @Param("statuses") List<VideoCallStatus> statuses);
}
