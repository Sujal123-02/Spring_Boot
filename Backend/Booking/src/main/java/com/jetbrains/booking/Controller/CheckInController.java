package com.jetbrains.booking.Controller;

import com.jetbrains.booking.DTO.request.CheckInRequest;
import com.jetbrains.booking.DTO.request.CreateShareLinkRequest;
import com.jetbrains.booking.DTO.request.StaffVerifyPinRequest;
import com.jetbrains.booking.DTO.request.TicketVerifyRequest;
import com.jetbrains.booking.DTO.response.CheckInResponse;
import com.jetbrains.booking.DTO.response.ShareLinkResponse;
import com.jetbrains.booking.DTO.response.StaffSessionViewResponse;
import com.jetbrains.booking.DTO.response.TicketVerifyResponse;
import com.jetbrains.booking.Service.CheckInService;
import com.jetbrains.booking.Service.StaffCheckInService;
import com.jetbrains.booking.Service.TicketService;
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
    private final TicketService ticketService;
    private final StaffCheckInService staffCheckInService;

    @PostMapping
    public ResponseEntity<CheckInResponse> markCheckIn(@Valid @RequestBody CheckInRequest request) {
        log.info("Mark check-in request: {}", request);
        CheckInResponse response = checkInService.markCheckIn(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/scan")
    public ResponseEntity<TicketVerifyResponse> scanTicket(@RequestBody TicketVerifyRequest request) {
        log.info("QR scan check-in request for activeSessionId={}", request != null ? request.getActiveSessionId() : null);
        return ResponseEntity.ok(ticketService.scanAndCheckIn(request));
    }

    @PostMapping("/share")
    public ResponseEntity<ShareLinkResponse> createShareLink(@RequestBody CreateShareLinkRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(staffCheckInService.createShareLink(request));
    }

    @PostMapping("/share/{shareToken}/verify")
    public ResponseEntity<StaffSessionViewResponse> verifyShareLink(
            @PathVariable String shareToken,
            @RequestBody StaffVerifyPinRequest request
    ) {
        return ResponseEntity.ok(staffCheckInService.verifyAndLoadSession(shareToken, request));
    }

    @PostMapping("/share/{shareToken}/scan")
    public ResponseEntity<TicketVerifyResponse> scanWithShareLink(
            @PathVariable String shareToken,
            @RequestBody StaffVerifyPinRequest request
    ) {
        return ResponseEntity.ok(staffCheckInService.scanWithStaffLink(shareToken, request));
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
