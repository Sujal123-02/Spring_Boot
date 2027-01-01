package com.jetbrains.booking.Scheduler;

import com.jetbrains.booking.Service.BookingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingExpiryScheduler {

    private final BookingService bookingService;

    @Scheduled(fixedDelay = 30000)
    public void releaseExpiredBookings() {
        List<UUID> expiredBookingIds = bookingService.getExpiredBookingIds(Instant.now());

        for (UUID bookingId : expiredBookingIds) {
            try {
                bookingService.expirePending(bookingId);
            } catch (Exception ex) {
                log.error("Failed to expire booking {}", bookingId, ex);
            }
        }
    }
}
