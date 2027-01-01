package com.jetbrains.experience.DTO.request;

import com.jetbrains.experience.enums.SessionStatus;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateSessionRequest {

    private LocalDateTime startDateTime;

    private LocalDateTime endDateTime;

    @Min(value = 1, message = "Seat capacity must be greater than 0")
    @Max(value = 5000, message = "Seat capacity cannot exceed 5000")
    private Integer capacity;

    @DecimalMin(value = "1", message = "Price must be greater than 0")
    @DecimalMax(value = "100000", message = "Price cannot exceed 100000")
    private BigDecimal price;

    private SessionStatus status;
}
