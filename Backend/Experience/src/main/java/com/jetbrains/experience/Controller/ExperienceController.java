package com.jetbrains.experience.Controller;

import com.jetbrains.experience.DTO.request.CreateExperienceRequest;
import com.jetbrains.experience.DTO.request.UpdateExperienceRequest;
import com.jetbrains.experience.DTO.response.ExperienceResponse;
import com.jetbrains.experience.Repository.ExperienceRepo;
import com.jetbrains.experience.Service.ExperienceService;
import com.jetbrains.experience.entity.Experience;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping({"/experiences", "/api/experiences"})
@RequiredArgsConstructor
@Slf4j
public class ExperienceController {
    private final ExperienceService experienceService;

    @PostMapping
    public ResponseEntity<ExperienceResponse> createExperience(@Valid @RequestBody CreateExperienceRequest request) {
        log.info("Create experience request: {}", request);
        ExperienceResponse response = experienceService.createExperience(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{experienceId}")
    public ResponseEntity<ExperienceResponse> getExperienceById(@PathVariable UUID experienceId) {
        log.info("Api request for experience: {}", experienceId);
        ExperienceResponse response = experienceService.getExperienceById(experienceId);
        return ResponseEntity.ok(response);

    }

    @GetMapping
    public ResponseEntity<List<ExperienceResponse>> getAllExperiences() {
        log.info("Api request for all experiences");

        List<ExperienceResponse> response = experienceService.GetAllExperiences();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/organizer/{organizerId}")
    public ResponseEntity<List<ExperienceResponse>> getExperiencesByOrganizer(@PathVariable UUID organizerId) {
        log.info("Api request for organizer experiences: {}", organizerId);
        return ResponseEntity.ok(experienceService.getExperiencesByOrganizer(organizerId));
    }

    @PutMapping("/{experienceId}")
    public ResponseEntity<ExperienceResponse> updateExperience(@PathVariable UUID experienceId, @Valid @RequestBody UpdateExperienceRequest request) {
        log.info("Update experience request: {}", request);
        ExperienceResponse response = experienceService.updateExperience(experienceId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{experienceId}")
    public ResponseEntity<ExperienceResponse> deleteExperience(@PathVariable UUID experienceId) {
        log.info("Delete experience request: {}", experienceId);
        experienceService.deleteExperience(experienceId);
        return ResponseEntity.noContent().build();
    }




}
