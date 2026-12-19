package org.example.searchservice.Dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class ActivitySearchRequest {
    private String keyword;

    private String categoryName;

    private String city;

    private BigDecimal minPrice;

    private BigDecimal maxPrice;

    private LocalDateTime startTime;

    private UUID organizerId;

    private Boolean availableOnly;
}
