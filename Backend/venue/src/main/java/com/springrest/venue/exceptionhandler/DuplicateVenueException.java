package com.springrest.venue.exceptionhandler;

public class DuplicateVenueException extends RuntimeException {
    public DuplicateVenueException(String message) {
        super(message);
    }
}
