package com.jetbrains.experience.DTO.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateExperienceRequest {
    @NotNull(message = "Organizer ID is required")
    private UUID organizerId;

    @NotNull(message = "Category ID is required")
    private UUID categoryId;

    @NotNull(message = "Venue ID is required")
    private UUID venueId;

    @NotBlank(message = "Title is required")
    @Size(max = 200, message = "Title cannot exceed 200 characters")
    private String title;

    private String description;

    private String coverImage;

}


