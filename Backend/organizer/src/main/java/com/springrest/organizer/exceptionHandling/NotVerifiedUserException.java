package com.springrest.organizer.exceptionHandling;

public class NotVerifiedUserException extends RuntimeException {
    public NotVerifiedUserException(String message) {
        super(message);
    }
}
