package com.jetbrains.experience.DTO.response;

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
public class SessionResponse {

    private UUID sessionId;

    private UUID experienceId;

    private LocalDateTime startDateTime;

    private LocalDateTime endDateTime;

    private Integer capacity;

    private Integer availableSeats;

    private BigDecimal price;

    private String status;
}
