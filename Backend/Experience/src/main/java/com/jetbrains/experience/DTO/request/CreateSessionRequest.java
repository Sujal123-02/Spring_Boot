package com.jetbrains.experience.DTO.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateSessionRequest {

    @NotNull(message = "Experience ID is required")
    private UUID experienceId;

    @NotNull(message = "Start date and time is required")
    private LocalDateTime startDateTime;

    @NotNull(message = "End date and time is required")
    private LocalDateTime endDateTime;

    @NotNull(message = "Capacity is required")
    @Min(value = 1, message = "Seat capacity must be greater than 0")
    @Max(value = 5000, message = "Seat capacity cannot exceed 5000")
    private Integer capacity;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "1", message = "Price must be greater than 0")
    @DecimalMax(value = "100000", message = "Price cannot exceed 100000")
    private BigDecimal price;
}
