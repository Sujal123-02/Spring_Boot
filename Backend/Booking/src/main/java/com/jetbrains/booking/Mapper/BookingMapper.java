package com.jetbrains.booking.Mapper;

import com.jetbrains.booking.DTO.response.BookingResponse;
import com.jetbrains.booking.entity.Booking;
import org.springframework.stereotype.Component;

@Component
public class BookingMapper {

    public BookingResponse toResponse(Booking booking) {
        return BookingResponse.builder()
                .bookingId(booking.getBookingId())
                .sessionId(booking.getSessionId())
                .userId(booking.getUserId())
                .paymentId(booking.getPaymentId())
                .bookingStatus(booking.getBookingStatus().name())
                .seatNumber(booking.getSeatNumber())
                .guestCount(booking.getGuestCount() != null ? booking.getGuestCount() : 1)
                .coGuests(booking.getCoGuests())
                .introductionPreference(booking.getIntroductionPreference())
                .pricePerPerson(booking.getPricePerPerson())
                .amount(booking.getAmount())
                .createdAt(booking.getCreatedAt())
                .bookedAt(booking.getBookedAt())
                .expireAt(booking.getExpireAt())
                .cancelAt(booking.getCancelAt())
                .build();
    }
}
