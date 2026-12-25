package com.jetbrains.experience.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Embeddable
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExperienceItineraryItem {

    @NotBlank(message = "Time label is required")
    @Size(max = 30, message = "Time label cannot exceed 30 characters")
    @Column(name = "time_label", nullable = false, length = 30)
    private String timeLabel;

    @NotBlank(message = "Step title is required")
    @Size(max = 120, message = "Step title cannot exceed 120 characters")
    @Column(name = "title", nullable = false, length = 120)
    private String title;

    @Size(max = 400, message = "Step description cannot exceed 400 characters")
    @Column(name = "description", length = 400)
    private String description;

    @Column(name = "sort_order")
    private Integer sortOrder;
}
