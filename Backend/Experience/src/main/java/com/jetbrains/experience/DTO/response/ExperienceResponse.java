package com.jetbrains.experience.DTO.response;

import com.jetbrains.experience.entity.ExperienceItineraryItem;
import com.jetbrains.experience.enums.VibeTag;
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
public class ExperienceResponse {

    private UUID experienceId;

    private UUID organizerId;

    private UUID categoryId;

    private UUID venueId;

    private String categoryName;

    private String title;

    private String description;

    private String coverImage;

    private Set<VibeTag> vibeTags;

    private List<String> included;

    private List<String> requirements;

    private List<String> galleryImages;

    private List<ExperienceItineraryItem> itinerary;

    private String visibility;

    private String approvalStatus;

    private String status;
}
