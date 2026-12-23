package com.jetbrains.experience.Exception;

import com.jetbrains.experience.DTO.response.ErrorResponse;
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
import feign.FeignException;
import feign.RetryableException;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(FeignException.NotFound.class)
    public ResponseEntity<ErrorResponse> handleFeignNotFound(FeignException.NotFound ex) {
        log.error("Upstream resource not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Referenced resource not found",
                "The linked organizer, venue, user, or session could not be found.",
                null
        );
    }

    @ExceptionHandler(FeignException.BadRequest.class)
    public ResponseEntity<ErrorResponse> handleFeignBadRequest(FeignException.BadRequest ex) {
        log.error("Upstream validation failed: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid reference data",
                "The linked service rejected the request details. Please verify and try again.",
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
        log.error("Upstream service error (status {}): {}", ex.status(), ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_GATEWAY,
                "Upstream service error",
                "Could not communicate with a connected service right now.",
                null
        );
    }

    @ExceptionHandler(ExperienceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleExperienceNotFoundException(ExperienceNotFoundException ex) {
        log.error("Experience not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Experience not found",
                "This experience is no longer available or could not be found.",
                null);
    }

    @ExceptionHandler(CategoryNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleCategoryNotFound(CategoryNotFoundException ex) {
        log.error("Category not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Category not found",
                "The selected category could not be found. Please choose another category.",
                null);
    }

    @ExceptionHandler(SessionNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleSessionNotFound(SessionNotFoundException ex) {
        log.error("Session not found: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Session not found",
                "This session is no longer available or may have been removed.",
                null);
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
                errors);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.error("Type mismatch for parameter '{}': {}", ex.getName(), ex.getValue());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid link",
                "We couldn't recognize that item reference. Please select an item from the list and try again.",
                null);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableRequest(HttpMessageNotReadableException ex) {
        log.error("Unreadable request body: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid input",
                "Some details you entered could not be processed. Please check your dates, numbers, and selections.",
                null);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFoundUrl(NoResourceFoundException ex) {
        log.error("Endpoint not found: {}", ex.getResourcePath());
        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Endpoint not found",
                "The requested URL was not found. Please check the endpoint path.",
                null);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Invalid request argument: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid request",
                ex.getMessage(),
                null);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponse> handleIllegalState(IllegalStateException ex) {
        log.warn("Session state conflict: {}", ex.getMessage());
        return buildResponse(
                HttpStatus.CONFLICT,
                "Seat reservation failed",
                ex.getMessage(),
                null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleException(Exception ex) {
        log.error("Unexpected error: ", ex);
        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal server error",
                "An unexpected error occurred on the server. Please try again later.",
                null);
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
