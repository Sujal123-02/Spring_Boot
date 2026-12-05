package com.springrest.organizer.exceptionHandling;

public class DuplicateUpiIdException extends RuntimeException {
    public DuplicateUpiIdException(String message) {
        super(message);
    }
}
