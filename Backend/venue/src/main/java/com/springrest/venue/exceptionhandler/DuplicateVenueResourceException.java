package com.springrest.venue.exceptionhandler;

public class DuplicateVenueResourceException extends RuntimeException {
    public DuplicateVenueResourceException(String message) {
        super(message);
    }
}
