package com.jetbrains.booking.Exception;

import com.jetbrains.booking.DTO.response.ErrorResponse;
import feign.FeignException;
import feign.RetryableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(BookingNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleBookingNotFound(BookingNotFoundException ex) {
        log.error("Booking not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Booking not found",
                "This booking could not be found or may have been cancelled.",
                null
        );
    }

    @ExceptionHandler(CheckInNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleCheckInNotFound(CheckInNotFoundException ex) {
        log.error("Check-in not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Check-in not found",
                "No check-in record was found for this booking.",
                null
        );
    }

    @ExceptionHandler(WaitlistNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleWaitlistNotFound(WaitlistNotFoundException ex) {
        log.error("Waitlist entry not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Waitlist entry not found",
                "This waitlist entry could not be found or has already been removed.",
                null
        );
    }

    @ExceptionHandler(MembershipRequiredException.class)
    public ResponseEntity<ErrorResponse> handleMembershipRequired(MembershipRequiredException ex) {
        log.warn("Members-only booking blocked: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.FORBIDDEN,
                "Club membership required",
                ex.getMessage(),
                null
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Invalid booking request: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid booking request",
                ex.getMessage(),
                null
        );
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponse> handleIllegalState(IllegalStateException ex) {
        log.error("Invalid booking state: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.CONFLICT,
                "Booking conflict",
                ex.getMessage(),
                null
        );
    }

    @ExceptionHandler(FeignException.NotFound.class)
    public ResponseEntity<ErrorResponse> handleFeignNotFound(FeignException.NotFound ex) {
        log.error("Upstream resource not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Referenced resource not found",
                "The requested user, session, or payment could not be found in the upstream service.",
                null
        );
    }

    @ExceptionHandler(FeignException.BadRequest.class)
    public ResponseEntity<ErrorResponse> handleFeignBadRequest(FeignException.BadRequest ex) {
        log.error("Upstream service rejected request: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid reference data",
                "A connected service rejected the request details. Please verify and try again.",
                null
        );
    }

    @ExceptionHandler(FeignException.Conflict.class)
    public ResponseEntity<ErrorResponse> handleFeignConflict(FeignException.Conflict ex) {
        log.warn("Upstream conflict: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.CONFLICT,
                "Seat unavailable",
                "This session is no longer open or has no available seats left.",
                null
        );
    }

    @ExceptionHandler(RetryableException.class)
    public ResponseEntity<ErrorResponse> handleServiceUnavailable(RetryableException ex) {
        log.error("Upstream service unreachable: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Service unavailable",
                "A required microservice is currently offline. Please try again shortly.",
                null
        );
    }

    @ExceptionHandler(FeignException.class)
    public ResponseEntity<ErrorResponse> handleFeignException(FeignException ex) {
        log.error("Upstream service communication error: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_GATEWAY,
                "Upstream service unavailable",
                "Could not communicate with a dependent service. Please make sure all required services are running.",
                null
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationException(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        for (FieldError error : ex.getFieldErrors()) {
            errors.put(error.getField(), error.getDefaultMessage());
        }

        log.error("Validation failed: {}", errors);
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Validation failed",
                "Please check the required fields and try again.",
                errors
        );
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.error("Type mismatch for parameter '{}': {}", ex.getName(), ex.getValue());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid link",
                "We couldn't recognize that booking reference. Please try again.",
                null
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableRequest(HttpMessageNotReadableException ex) {
        log.error("Unreadable request body: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid input",
                "Some details you entered could not be processed. Please check your values and try again.",
                null
        );
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFoundUrl(NoResourceFoundException ex) {
        log.error("Endpoint not found: {}", ex.getResourcePath());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Endpoint not found",
                "The requested URL was not found. Please check the endpoint path.",
                null
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleException(Exception ex) {
        log.error("Unexpected error: ", ex);
        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal server error",
                "An unexpected error occurred on the server. Please try again later.",
                null
        );
    }

    private ResponseEntity<ErrorResponse> buildResponse(
            HttpStatus status, String error, String message, Map<String, String> fieldErrors) {
        ErrorResponse response = ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(status.value())
                .error(error)
                .message(message)
                .fieldErrors(fieldErrors)
                .build();
        return ResponseEntity.status(status).body(response);
    }
}
