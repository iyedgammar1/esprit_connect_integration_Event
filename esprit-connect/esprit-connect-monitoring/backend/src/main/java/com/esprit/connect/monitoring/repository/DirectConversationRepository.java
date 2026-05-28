package com.esprit.connect.monitoring.repository;

import com.esprit.connect.monitoring.entity.DirectConversation;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DirectConversationRepository extends JpaRepository<DirectConversation, Long> {
    @Query("""
            select c from DirectConversation c
            where (c.participantOne.id = :firstUserId and c.participantTwo.id = :secondUserId)
               or (c.participantOne.id = :secondUserId and c.participantTwo.id = :firstUserId)
            """)
    Optional<DirectConversation> findBetween(@Param("firstUserId") Long firstUserId, @Param("secondUserId") Long secondUserId);

    @Query("""
            select c from DirectConversation c
            where c.participantOne.id = :userId or c.participantTwo.id = :userId
            order by c.lastMessageAt desc
            """)
    List<DirectConversation> findForUser(@Param("userId") Long userId);

    @Query("""
            select c from DirectConversation c
            where c.participantOne.id = :userId or c.participantTwo.id = :userId
            order by c.lastMessageAt desc
            """)
    List<DirectConversation> findForUser(@Param("userId") Long userId, Pageable pageable);
}
