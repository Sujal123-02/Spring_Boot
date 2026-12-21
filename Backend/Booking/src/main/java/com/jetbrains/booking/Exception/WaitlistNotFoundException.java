package com.jetbrains.booking.Exception;

import java.util.UUID;

public class WaitlistNotFoundException extends RuntimeException {
    public WaitlistNotFoundException(UUID waitlistId) {
        super("Waitlist entry not found with id: " + waitlistId);
    }
}
