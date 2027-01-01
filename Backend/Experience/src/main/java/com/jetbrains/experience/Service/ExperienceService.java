package com.jetbrains.experience.Service;

import com.jetbrains.experience.DTO.request.CreateExperienceRequest;
import com.jetbrains.experience.DTO.request.UpdateExperienceRequest;
import com.jetbrains.experience.DTO.response.ExperienceResponse;
import com.jetbrains.experience.entity.Experience;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.UUID;

public interface ExperienceService {
    ExperienceResponse createExperience(CreateExperienceRequest request);

    ExperienceResponse getExperienceById(UUID id);

    List<ExperienceResponse> GetAllExperiences();

    List<ExperienceResponse> getExperiencesByOrganizer(UUID organizerId);

    ExperienceResponse updateExperience(UUID id, UpdateExperienceRequest updatedExperience);

    void deleteExperience(UUID id);
}
