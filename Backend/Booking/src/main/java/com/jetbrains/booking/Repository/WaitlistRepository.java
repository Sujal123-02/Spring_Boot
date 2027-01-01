package com.jetbrains.booking.Repository;

import com.jetbrains.booking.entity.Waitlist;
import com.jetbrains.booking.enums.WaitlistStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WaitlistRepository extends JpaRepository<Waitlist, UUID> {

    boolean existsBySessionIdAndUserIdAndStatusIn(UUID sessionId, UUID userId, List<WaitlistStatus> statuses);
    Optional<Waitlist> findFirstBySessionIdAndUserIdOrderByCreatedAtDescWaitlistIdDesc(UUID sessionId, UUID userId);
    @Query("""
        SELECT DISTINCT w.sessionId
        FROM Waitlist w
        WHERE w.status IN :statuses
    """)
    List<UUID> findActiveSessionIds(@Param("statuses")List<WaitlistStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT w
        FROM Waitlist w
        WHERE w.sessionId = :sessionId
        ORDER BY w.createdAt ASC, w.waitlistId ASC
    """)
    List<Waitlist> findSessionQueueForUpdate(@Param("sessionId") UUID sessionId);

    @Query("""
        SELECT w.sessionId
        FROM Waitlist w
        WHERE w.waitlistId = :id
    """)
    Optional<UUID> findSessionIdByWaitlistId(

            @Param("id") UUID id
    );
}
