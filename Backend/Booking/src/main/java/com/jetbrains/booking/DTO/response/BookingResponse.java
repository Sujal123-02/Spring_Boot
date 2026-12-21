package com.jetbrains.booking.DTO.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingResponse {

    private UUID bookingId;
    private UUID sessionId;
    private UUID userId;
    private UUID paymentId;
    private String bookingStatus;
    private String seatNumber;
    private BigDecimal amount;
    private Instant createdAt;
    private Instant bookedAt;
}
