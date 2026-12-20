package com.springrest.identity.exceptionHandling;

public class SavedGuestNotFoundException extends RuntimeException {
    public SavedGuestNotFoundException(String message) {
        super(message);
    }
}
