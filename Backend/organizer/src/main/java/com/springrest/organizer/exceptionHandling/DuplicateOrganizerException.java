package com.springrest.organizer.exceptionHandling;

public class DuplicateOrganizerException extends RuntimeException {
    public DuplicateOrganizerException(String message) {
        super(message);
    }
}
