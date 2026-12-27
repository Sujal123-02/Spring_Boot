package com.springrest.venue.exceptionhandler;

public class VenueImageNotFoundException extends RuntimeException {
    public VenueImageNotFoundException(String message) {
        super(message);
    }
}
