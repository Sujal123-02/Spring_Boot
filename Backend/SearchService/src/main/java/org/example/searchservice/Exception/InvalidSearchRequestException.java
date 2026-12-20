package org.example.searchservice.Exception;

public class InvalidSearchRequestException extends RuntimeException{
    public InvalidSearchRequestException(String message) {
        super(message);
    }
}
