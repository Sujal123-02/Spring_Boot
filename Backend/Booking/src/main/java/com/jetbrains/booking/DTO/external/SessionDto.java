package com.jetbrains.booking.DTO.external;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class SessionDto {
    private UUID sessionId;
    private UUID experienceId;
    private LocalDateTime startDateTime;
    private LocalDateTime endDateTime;
    private Integer capacity;
    private Integer availableSeats;
    private BigDecimal price;
    private String status;
}
