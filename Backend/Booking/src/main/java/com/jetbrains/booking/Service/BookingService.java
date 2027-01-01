package com.jetbrains.booking.Service;

import com.jetbrains.booking.DTO.request.CreateBookingRequest;
import com.jetbrains.booking.DTO.request.UpdateBookingRequest;
import com.jetbrains.booking.DTO.response.BookingResponse;

import java.util.List;
import java.util.UUID;

public interface BookingService {
    BookingResponse createBooking(CreateBookingRequest request);

    BookingResponse getBookingById(UUID bookingId);

    List<BookingResponse> getAllBookings();

    List<BookingResponse> getBookingsByUserId(UUID userId);

    List<BookingResponse> getBookingsBySessionId(UUID sessionId);

    BookingResponse updateBooking(UUID bookingId, UpdateBookingRequest request);

    void cancelBooking(UUID bookingId);
}
