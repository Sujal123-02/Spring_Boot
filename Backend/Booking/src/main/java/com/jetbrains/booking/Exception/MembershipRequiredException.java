package com.jetbrains.booking.Exception;

public class MembershipRequiredException extends RuntimeException {
    public MembershipRequiredException(String message) {
        super(message);
    }
}
