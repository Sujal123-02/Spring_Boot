package com.springrest.organizer.exceptionHandling;

public class OrganizerDocumentNotFoundException extends RuntimeException {
    public OrganizerDocumentNotFoundException(String message) {
        super(message);
    }
}
