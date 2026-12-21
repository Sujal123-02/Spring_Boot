package com.jetbrains.booking.Exception;

import java.util.UUID;

public class CheckInNotFoundException extends RuntimeException {
    public CheckInNotFoundException(UUID bookingId) {
        super("Check-in record not found for booking id: " + bookingId);
    }
}
