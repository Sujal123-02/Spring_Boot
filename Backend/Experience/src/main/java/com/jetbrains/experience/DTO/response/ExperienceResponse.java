package com.jetbrains.experience.DTO.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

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

    private String visibility;

    private String approvalStatus;

    private String status;
}
