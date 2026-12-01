package org.example.paymentservice.Dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class CreatePaymentRequest {
    @NotNull
    private UUID bookingId;

    @NotNull
    @Positive
    private BigDecimal amount;

    private String provider;
}
