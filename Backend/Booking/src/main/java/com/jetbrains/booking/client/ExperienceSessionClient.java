package com.jetbrains.booking.client;

import com.jetbrains.booking.DTO.external.ExperienceDto;
import com.jetbrains.booking.DTO.external.SessionDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

@FeignClient(name = "experience-service", url = "${services.experience.url:http://localhost:9005}")
public interface ExperienceSessionClient {

    @GetMapping("/api/sessions/{sessionId}")
    SessionDto getSessionById(@PathVariable("sessionId") UUID sessionId);

    @GetMapping("/api/experiences/{experienceId}")
    ExperienceDto getExperienceById(@PathVariable("experienceId") UUID experienceId);

    @PutMapping("/api/sessions/{sessionId}")
    SessionDto updateSession(@PathVariable("sessionId") UUID sessionId, @RequestBody Map<String, Object> request);

    @PostMapping("/internal/sessions/{sessionId}/reserve")
    SessionDto reserveSeats(@PathVariable("sessionId") UUID sessionId, @RequestParam("count") int count);

    @PostMapping("/internal/sessions/{sessionId}/release")
    SessionDto releaseSeats(@PathVariable("sessionId") UUID sessionId, @RequestParam("count") int count);
}