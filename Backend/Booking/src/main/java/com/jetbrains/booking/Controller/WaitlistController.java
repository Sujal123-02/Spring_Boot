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

    @GetMapping("/session/{sessionId}/user/{userId}")
    public ResponseEntity<WaitlistResponse> getMyWaitlist(
            @PathVariable UUID sessionId,
            @PathVariable UUID userId) {
        return ResponseEntity.ok(waitlistService.getMyWaitlist(sessionId, userId));
    }

    @DeleteMapping("/{waitlistId}")
    public ResponseEntity<Void> removeFromWaitlist(@PathVariable UUID waitlistId) {
        log.info("Remove waitlist entry: {}", waitlistId);
        waitlistService.removeFromWaitlist(waitlistId);
        return ResponseEntity.noContent().build();
    }
}
