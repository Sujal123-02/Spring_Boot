package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class JoinClubRequest {
    @NotNull(message = "User ID is required")
    private UUID userId;

    private String userName;
    private String neighborhood;
    private String experienceLevel;
    private Boolean comingSolo = true;
    private String joinNote;
}
