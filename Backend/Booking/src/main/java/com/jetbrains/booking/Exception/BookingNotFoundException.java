package com.jetbrains.booking.Exception;

import java.util.UUID;

public class BookingNotFoundException extends RuntimeException {
    public BookingNotFoundException(UUID bookingId) {
        super("Booking not found with id: " + bookingId);
    }
}
