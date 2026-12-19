package org.example.searchservice.Dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class ActivitySearchResponse {
    private UUID activityId;

    private UUID organizerId;

    private String title;

    private String description;

    private String categoryName;

    private String venueName;

    private String city;

    private LocalDateTime startTime;

    private LocalDateTime endTime;

    private BigDecimal price;

    private Integer availableSeats;
}
