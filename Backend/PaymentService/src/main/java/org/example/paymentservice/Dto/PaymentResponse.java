package org.example.paymentservice.Dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class PaymentResponse {    private UUID paymentId;
    private UUID bookingId;
    private BigDecimal amount;
    private String paymentStatus;
    private String provider;
    private String providerReference;
    private LocalDateTime createdAt;
    private LocalDateTime paidAt;
}
