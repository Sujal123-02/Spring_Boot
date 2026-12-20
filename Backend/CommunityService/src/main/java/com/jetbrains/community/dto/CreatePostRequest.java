package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class CreatePostRequest {
    @NotNull(message = "Author ID is required")
    private UUID authorId;

    @NotBlank(message = "Author name is required")
    private String authorName;

    @NotBlank(message = "Tag is required")
    private String tag;

    @NotBlank(message = "Content is required")
    private String content;
}
