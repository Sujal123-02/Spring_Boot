package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class CreateReplyRequest {
    @NotNull(message = "Author ID is required")
    private UUID authorId;

    @NotBlank(message = "Author name is required")
    private String authorName;

    @NotBlank(message = "Reply text is required")
    private String content;
}
