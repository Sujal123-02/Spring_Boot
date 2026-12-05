package com.springrest.venue.exceptionhandler;

public class VenueResourceNotFoundException extends RuntimeException {
    public VenueResourceNotFoundException(String message) {
        super(message);
    }
}
