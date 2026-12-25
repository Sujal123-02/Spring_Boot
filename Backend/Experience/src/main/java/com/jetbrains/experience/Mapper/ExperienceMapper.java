package com.jetbrains.experience.Mapper;

import com.jetbrains.experience.DTO.response.ExperienceResponse;
import com.jetbrains.experience.entity.Experience;
import org.springframework.stereotype.Component;

@Component
public class ExperienceMapper {

    public ExperienceResponse toResponse(Experience experience) {
        return ExperienceResponse.builder()
                .experienceId(experience.getExperienceId())
                .organizerId(experience.getOrganizerId())
                .categoryId(experience.getCategory().getCategoryId())
                .venueId(experience.getVenueId())
                .categoryName(experience.getCategory().getName())
                .title(experience.getTitle())
                .description(experience.getDescription())
                .coverImage(experience.getCoverImage())
                .vibeTags(experience.getVibeTags())
                .included(experience.getIncluded())
                .requirements(experience.getRequirements())
                .galleryImages(experience.getGalleryImages())
                .itinerary(experience.getItinerary())
                .visibility(experience.getVisibility().name())
                .approvalStatus(experience.getApprovalStatus().name())
                .status(experience.getStatus().name())
                .build();
    }
}
