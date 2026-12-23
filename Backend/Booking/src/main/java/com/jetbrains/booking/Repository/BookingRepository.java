package com.jetbrains.booking.Repository;

import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.enums.BookingStatus;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {
    List<Booking> findByUserId(UUID userId);
    List<Booking> findBySessionId(UUID sessionId);
    List<Booking>findByBookingStatusAndExpireAtBefore(BookingStatus bookingStatus, Instant now);

    List<Booking> findByBookingStatusAndExpireAtBefore(BookingStatus bookingStatus, Instant expireAtBefore, Sort sort);
}
