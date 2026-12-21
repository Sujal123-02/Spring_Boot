package com.jetbrains.booking.DTO.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateBookingRequest {

    @NotNull(message = "Session ID is required")
    private UUID sessionId;

    @NotNull(message = "User ID is required")
    private UUID userId;

    private String seatNumber;

    @NotNull(message = "Amount is required")
    private BigDecimal amount;
}
