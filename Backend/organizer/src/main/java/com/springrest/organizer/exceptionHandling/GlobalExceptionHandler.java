package com.springrest.organizer.exceptionHandling;

import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private final static Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(DuplicateOrganizerException.class)
    public ResponseEntity<String> handleDuplicateOrganizerException(DuplicateOrganizerException duplicateOrganizerException) {
        return new ResponseEntity<>(duplicateOrganizerException.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(NotVerifiedUserException.class)
    public ResponseEntity<String> handleNotVerifiedUserException (NotVerifiedUserException notVerifiedUserException) {
        return new ResponseEntity<>(notVerifiedUserException.getMessage(), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<String> handleUserNotFoundException(UserNotFoundException userNotFoundException) {
        return new ResponseEntity<>(userNotFoundException.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(OrganizerNotFoundException.class)
    public ResponseEntity<String> handleOrganizerNotFoundException(OrganizerNotFoundException organizerNotFoundException) {
        return new ResponseEntity<>(organizerNotFoundException.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleIllegalArgumentException(IllegalArgumentException illegalArgumentException) {
        return new ResponseEntity<>(illegalArgumentException.getMessage(), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<String> handleMethodArgumentMismatchException(MethodArgumentTypeMismatchException ex) {
        logger.error("Unexpected error", ex);
        return new ResponseEntity<> ("Invalid ID",  HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<String> handleHttpMessageNotReadableException(HttpMessageNotReadableException ex) {
        logger.error("Unexpected error", ex);
        return new ResponseEntity<>("Wrong JSON format",   HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(FeignException.NotFound.class)
    public ResponseEntity<String> handleFeignExceptionNotFound(FeignException.NotFound feignException) {
        return new ResponseEntity<>(feignException.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<String> handleException(Exception exception) {
        logger.error(exception.getMessage(), exception);
        return new ResponseEntity<>("Unexpected Error Occurred", HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(BankAccountNotFoundException.class)
    public ResponseEntity<String> handleBankAccountNotFoundException(BankAccountNotFoundException bankAccountNotFoundException) {
        return new ResponseEntity<>(bankAccountNotFoundException.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(DuplicateAccountNumberException.class)
    public ResponseEntity<String> handleDuplicateAccountNumberException(DuplicateAccountNumberException duplicateAccountNumberException) {
        return new ResponseEntity<>(duplicateAccountNumberException.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(DuplicateUpiIdException.class)
    public ResponseEntity<String>  handleDuplicateUpiIdException(DuplicateUpiIdException duplicateUpiIdException) {
        return new ResponseEntity<>(duplicateUpiIdException.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(DuplicateDocumentException.class)
    public ResponseEntity<String> handleDuplicateDocumentException(DuplicateDocumentException duplicateDocumentException) {
        return new ResponseEntity<>(duplicateDocumentException.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(OrganizerDocumentNotFoundException.class)
    public ResponseEntity<String> handleOrganizerDocumentNotFoundException(OrganizerDocumentNotFoundException organizerDocumentNotFoundException) {
        return new ResponseEntity<>(organizerDocumentNotFoundException.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<String> handleIllegalStateException(IllegalStateException illegalStateException) {
        return new ResponseEntity<>(illegalStateException.getMessage(), HttpStatus.BAD_REQUEST);
    }
}
