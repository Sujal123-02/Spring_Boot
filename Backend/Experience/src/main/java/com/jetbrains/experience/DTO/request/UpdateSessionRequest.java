package com.jetbrains.experience.DTO.request;

import com.jetbrains.experience.enums.SessionStatus;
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

    private Integer capacity;

    private BigDecimal price;

    private SessionStatus status;
}
