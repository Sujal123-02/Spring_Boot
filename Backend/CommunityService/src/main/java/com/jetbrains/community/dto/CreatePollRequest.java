package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class CreatePollRequest {
    @NotBlank(message = "City is required")
    private String city;

    @NotBlank(message = "Question is required")
    private String question;

    @NotEmpty(message = "At least 2 poll options are required")
    private List<String> options;

    private UUID clubId;
    private UUID createdByUserId;
    private String createdByName;
    private String creatorRole;
}
