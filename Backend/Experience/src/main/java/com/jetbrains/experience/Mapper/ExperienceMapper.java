package com.jetbrains.experience.Mapper;

import com.jetbrains.experience.DTO.response.ExperienceResponse;
import com.jetbrains.experience.entity.Experience;
import com.jetbrains.experience.enums.ExperienceCategory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;

@Component
public class ExperienceMapper {

    public ExperienceResponse toResponse(Experience experience) {
        ExperienceCategory cat = experience.getCategory();
        String customCat = experience.getCustomCategory();
        String categoryLabel = cat == ExperienceCategory.OTHER && customCat != null && !customCat.isBlank()
                ? customCat.trim()
                : (cat != null ? cat.getLabel() : null);

        return ExperienceResponse.builder()
                .experienceId(experience.getExperienceId())
                .organizerId(experience.getOrganizerId())
                .category(cat)
                .customCategory(customCat)
                .categoryLabel(categoryLabel)
                .venueId(experience.getVenueId())
                .title(experience.getTitle())
                .description(experience.getDescription())
                .coverImage(experience.getCoverImage())
                .vibeTags(experience.getVibeTags() != null ? new LinkedHashSet<>(experience.getVibeTags()) : new LinkedHashSet<>())
                .included(experience.getIncluded() != null ? new ArrayList<>(experience.getIncluded()) : new ArrayList<>())
                .requirements(experience.getRequirements() != null ? new ArrayList<>(experience.getRequirements()) : new ArrayList<>())
                .galleryImages(experience.getGalleryImages() != null ? new ArrayList<>(experience.getGalleryImages()) : new ArrayList<>())
                .itinerary(experience.getItinerary() != null ? new ArrayList<>(experience.getItinerary()) : new ArrayList<>())
                .visibility(experience.getVisibility().name())
                .approvalStatus(experience.getApprovalStatus().name())
                .status(experience.getStatus().name())
                .build();
    }
}
