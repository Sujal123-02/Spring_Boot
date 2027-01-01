package com.jetbrains.booking.Controller;

import com.jetbrains.booking.DTO.request.CreateBookingRequest;
import com.jetbrains.booking.DTO.request.UpdateBookingRequest;
import com.jetbrains.booking.DTO.response.BookingResponse;
import com.jetbrains.booking.DTO.response.SessionInsightsResponse;
import com.jetbrains.booking.Service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@Slf4j
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody CreateBookingRequest request) {
        log.info("Create booking request: {}", request);
        BookingResponse response = bookingService.createBooking(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<BookingResponse> getBookingById(@PathVariable UUID bookingId) {
        log.info("Get booking request: {}", bookingId);
        BookingResponse response = bookingService.getBookingById(bookingId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByUserId(@PathVariable UUID userId) {
        log.info("Get bookings for user request: {}", userId);
        List<BookingResponse> response = bookingService.getBookingsByUserId(userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/session/{sessionId}")
    public ResponseEntity<List<BookingResponse>> getBookingsBySessionId(@PathVariable UUID sessionId) {
        log.info("Get bookings for session request: {}", sessionId);
        List<BookingResponse> response = bookingService.getBookingsBySessionId(sessionId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/session/{sessionId}/insights")
    public ResponseEntity<SessionInsightsResponse> getSessionInsights(@PathVariable UUID sessionId) {
        return ResponseEntity.ok(bookingService.getSessionInsights(sessionId));
    }

    @GetMapping
    public ResponseEntity<List<BookingResponse>> getAllBookings() {
        log.info("Get all bookings request");
        List<BookingResponse> response = bookingService.getAllBookings();
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{bookingId}")
    public ResponseEntity<BookingResponse> updateBooking(
            @PathVariable UUID bookingId,
            @Valid @RequestBody UpdateBookingRequest request) {
        log.info("Update booking request: {}", bookingId);
        BookingResponse response = bookingService.updateBooking(bookingId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{bookingId}")
    public ResponseEntity<Void> cancelBooking(@PathVariable UUID bookingId) {
        log.info("Cancel booking request: {}", bookingId);
        bookingService.cancelBooking(bookingId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{bookingId}/cancel")
    public ResponseEntity<BookingResponse> cancelBookingPasses(
            @PathVariable UUID bookingId,
            @RequestParam(defaultValue = "0") int cancelCount) {
        log.info("Partial/full cancel booking request: bookingId={}, cancelCount={}", bookingId, cancelCount);
        return ResponseEntity.ok(bookingService.cancelBookingPasses(bookingId, cancelCount));
    }
}
