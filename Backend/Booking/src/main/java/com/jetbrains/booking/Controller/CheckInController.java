package com.jetbrains.booking.Controller;

import com.jetbrains.booking.DTO.request.CheckInRequest;
import com.jetbrains.booking.DTO.response.CheckInResponse;
import com.jetbrains.booking.Service.CheckInService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/check-ins")
@RequiredArgsConstructor
@Slf4j
public class CheckInController {

    private final CheckInService checkInService;

    @PostMapping
    public ResponseEntity<CheckInResponse> markCheckIn(@Valid @RequestBody CheckInRequest request) {
        log.info("Mark check-in request: {}", request);
        CheckInResponse response = checkInService.markCheckIn(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<CheckInResponse> getCheckInByBookingId(@PathVariable UUID bookingId) {
        log.info("Get check-in for booking: {}", bookingId);
        CheckInResponse response = checkInService.getCheckInByBookingId(bookingId);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<CheckInResponse>> getAllCheckIns() {
        log.info("Get all check-ins request");
        List<CheckInResponse> response = checkInService.getAllCheckIns();
        return ResponseEntity.ok(response);
    }
}
