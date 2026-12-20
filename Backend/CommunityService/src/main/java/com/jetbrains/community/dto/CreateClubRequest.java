package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateClubRequest {
    @NotBlank(message = "Club name is required")
    private String name;

    @NotBlank(message = "Host name is required")
    private String hostName;

    @NotBlank(message = "Cadence is required")
    private String cadence;

    @NotBlank(message = "City is required")
    private String city;

    @NotBlank(message = "Neighborhood is required")
    private String neighborhood;

    private String clubTag;

    @NotBlank(message = "Description is required")
    private String description;

    private String hostNote;
    private String imageUrl;
    private String experienceRef;
    private String joinPolicy;
}
