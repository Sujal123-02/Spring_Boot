package com.jetbrains.booking.Scheduler;

import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.client.ExperienceSessionClient;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.enums.BookingStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingExpiryScheduler {
    private final BookingRepository bookingRepository;
    private final ExperienceSessionClient experienceSessionClient;

    @Scheduled(fixedRate=30000)
    public void releaseExpiredBookings() {
        List<Booking> expiredBookings = bookingRepository.findByBookingStatusAndExpireAtBefore(BookingStatus.PENDING, Instant.now());
        for(Booking booking : expiredBookings) {
            try{
                int seatsToRelease = (booking.getGuestCount() != null && booking.getGuestCount() > 0)
                        ? booking.getGuestCount()
                        : 1;
                experienceSessionClient.releaseSeats(booking.getSessionId(), seatsToRelease);

                booking.setBookingStatus(BookingStatus.EXPIRED);
                bookingRepository.save(booking);

                log.info("Expired booking {} released {} seat(s)", booking.getBookingId(), seatsToRelease);
            } catch (Exception e) {
                log.error("Failed to release seat");
            }
        }
    }
}
