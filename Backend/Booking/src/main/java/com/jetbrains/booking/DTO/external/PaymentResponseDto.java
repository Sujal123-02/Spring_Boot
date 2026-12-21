package com.jetbrains.booking.DTO.external;

import lombok.Data;
import java.math.BigDecimal;
import java.util.UUID;

@Data
public class PaymentResponseDto {
    private UUID paymentId;
    private UUID bookingId;
    private BigDecimal amount;
    private String paymentStatus;
    private String provider;
    private String providerReference;
}