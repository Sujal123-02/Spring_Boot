package com.springrest.venue.exceptionhandler;

public class InvalidOrganizerStateException extends RuntimeException {
    public InvalidOrganizerStateException(String message) {
        super(message);
    }
}
