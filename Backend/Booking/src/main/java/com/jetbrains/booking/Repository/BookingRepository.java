package com.jetbrains.booking.Repository;

import com.jetbrains.booking.DTO.response.SessionInsightsResponse;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.enums.BookingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {
    List<Booking> findByUserId(UUID userId);

    List<Booking> findBySessionId(UUID sessionId);

    List<Booking> findByBookingStatusAndExpireAtBefore(BookingStatus bookingStatus, Instant now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT b
    FROM Booking b
    WHERE b.bookingId = :id
""")
    Optional<Booking> lockByID(@Param("id") UUID id);

    boolean existsBySessionIdAndUserIdAndBookingStatusIn(UUID sessionId, UUID userId, List<BookingStatus> statuses);

    @Query("""
        SELECT new com.jetbrains.booking.DTO.response.SessionInsightsResponse(
            COALESCE(SUM(CASE WHEN b.guestCount IS NULL OR b.guestCount <= 0 THEN 1 ELSE b.guestCount END), 0L),
            COALESCE(SUM(CASE WHEN b.guestCount IS NULL OR b.guestCount = 1 THEN 1L ELSE 0L END), 0L)
        )
        FROM Booking b
        WHERE b.sessionId = :sessionId
          AND b.bookingStatus = com.jetbrains.booking.enums.BookingStatus.CONFIRMED
    """)
    SessionInsightsResponse insights(@Param("sessionId") UUID sessionId);

}