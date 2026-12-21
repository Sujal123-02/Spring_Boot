package com.jetbrains.experience.DTO.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateExperienceRequest {
    private UUID venueId;

    @NotBlank(message="Title is required")
    private String Title;

    private String description;

    private String coverImage;

}
