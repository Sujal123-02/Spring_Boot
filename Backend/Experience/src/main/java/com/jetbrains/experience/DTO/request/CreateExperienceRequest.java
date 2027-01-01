package com.jetbrains.experience.DTO.request;

import com.jetbrains.experience.entity.ExperienceItineraryItem;
import com.jetbrains.experience.enums.ExperienceCategory;
import com.jetbrains.experience.enums.ExperienceStatus;
import com.jetbrains.experience.enums.Visibility;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateExperienceRequest {

    @NotNull(message = "Organizer ID is required")
    private UUID organizerId;

    @NotNull(message = "Category is required")
    private ExperienceCategory category;

    @Size(max = 40, message = "Custom category cannot exceed 40 characters")
    private String customCategory;

    @NotNull(message = "Venue ID is required")
    private UUID venueId;

    @NotBlank(message = "Title is required")
    @Size(max = 200, message = "Title cannot exceed 200 characters")
    private String title;

    private String description;

    private String coverImage;

    @Size(max = 3, message = "You can pick up to 3 vibe tags")
    private Set<String> vibeTags;

    private List<String> included;

    private List<String> requirements;

    private List<String> galleryImages;

    private List<@Valid ExperienceItineraryItem> itinerary;

    private Visibility visibility;

    private ExperienceStatus status;
}
