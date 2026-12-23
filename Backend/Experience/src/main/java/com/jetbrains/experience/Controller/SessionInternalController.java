package com.jetbrains.experience.Controller;

import com.jetbrains.experience.DTO.response.SessionResponse;
import com.jetbrains.experience.Service.ExperienceSessionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/internal/sessions")
@RequiredArgsConstructor
@Slf4j
public class SessionInternalController {

    private final ExperienceSessionService sessionService;

    @PostMapping("/{sessionId}/reserve")
    public ResponseEntity<SessionResponse> reserveSeats(
            @PathVariable UUID sessionId,
            @RequestParam(defaultValue = "1") int count) {
        log.info("Internal request to reserve {} seat(s) for session: {}", count, sessionId);
        return ResponseEntity.ok(sessionService.reserveSeats(sessionId, count));
    }

    @PostMapping("/{sessionId}/release")
    public ResponseEntity<SessionResponse> releaseSeats(
            @PathVariable UUID sessionId,
            @RequestParam(defaultValue = "1") int count) {
        log.info("Internal request to release {} seat(s) for session: {}", count, sessionId);
        return ResponseEntity.ok(sessionService.releaseSeats(sessionId, count));
    }
}
