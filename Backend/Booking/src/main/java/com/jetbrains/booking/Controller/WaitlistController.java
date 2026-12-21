package com.jetbrains.booking.Controller;

import com.jetbrains.booking.DTO.request.CreateWaitlistRequest;
import com.jetbrains.booking.DTO.response.WaitlistResponse;
import com.jetbrains.booking.Service.WaitlistService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/waitlist")
@RequiredArgsConstructor
@Slf4j
public class WaitlistController {

    private final WaitlistService waitlistService;

    @PostMapping
    public ResponseEntity<WaitlistResponse> joinWaitlist(@Valid @RequestBody CreateWaitlistRequest request) {
        log.info("Join waitlist request: {}", request);
        WaitlistResponse response = waitlistService.joinWaitlist(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/session/{sessionId}")
    public ResponseEntity<List<WaitlistResponse>> getWaitlistBySession(@PathVariable UUID sessionId) {
        log.info("Get waitlist for session: {}", sessionId);
        List<WaitlistResponse> response = waitlistService.getWaitlistBySession(sessionId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{waitlistId}")
    public ResponseEntity<Void> removeFromWaitlist(@PathVariable UUID waitlistId) {
        log.info("Remove waitlist entry: {}", waitlistId);
        waitlistService.removeFromWaitlist(waitlistId);
        return ResponseEntity.noContent().build();
    }
}
