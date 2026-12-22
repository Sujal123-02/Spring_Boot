package com.jetbrains.booking.Exception;

public class UnauthorizedCheckInException extends RuntimeException {
    public UnauthorizedCheckInException(String message) {
        super(message);
    }
}
