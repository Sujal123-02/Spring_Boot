package com.jetbrains.experience.Controller;

import com.jetbrains.experience.DTO.request.CreateSessionRequest;
import com.jetbrains.experience.DTO.request.UpdateSessionRequest;
import com.jetbrains.experience.DTO.response.SessionResponse;
import com.jetbrains.experience.Service.ExperienceSessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
@Slf4j
public class ExperienceSessionController {

    private final ExperienceSessionService sessionService;

    @PostMapping
    public ResponseEntity<SessionResponse> createSession(@Valid @RequestBody CreateSessionRequest request) {
        log.info("Create session request: {}", request);
        SessionResponse response = sessionService.createSession(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{sessionId}")
    public ResponseEntity<SessionResponse> getSessionById(@PathVariable UUID sessionId) {
        log.info("Get session request: {}", sessionId);
        SessionResponse response = sessionService.getSessionById(sessionId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/experience/{experienceId}")
    public ResponseEntity<List<SessionResponse>> getSessionsByExperienceId(@PathVariable UUID experienceId) {
        log.info("Get sessions by experience request: {}", experienceId);
        List<SessionResponse> response = sessionService.getSessionsByExperienceId(experienceId);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<SessionResponse>> getAllSessions() {
        log.info("Get all sessions request");
        List<SessionResponse> response = sessionService.getAllSessions();
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{sessionId}")
    public ResponseEntity<SessionResponse> updateSession(
            @PathVariable UUID sessionId,
            @Valid @RequestBody UpdateSessionRequest request) {
        log.info("Update session request: {}", sessionId);
        SessionResponse response = sessionService.updateSession(sessionId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{sessionId}")
    public ResponseEntity<Void> deleteSession(@PathVariable UUID sessionId) {
        log.info("Delete session request: {}", sessionId);
        sessionService.deleteSession(sessionId);
        return ResponseEntity.noContent().build();
    }
}
