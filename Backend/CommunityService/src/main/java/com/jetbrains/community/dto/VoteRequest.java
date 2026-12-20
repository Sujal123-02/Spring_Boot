package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class VoteRequest {
    @NotNull(message = "User ID is required")
    private UUID userId;

    @NotNull(message = "Option ID is required")
    private UUID optionId;
}
