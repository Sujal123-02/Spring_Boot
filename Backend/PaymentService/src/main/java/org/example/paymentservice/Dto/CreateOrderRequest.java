package org.example.paymentservice.Dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateOrderRequest {

    @NotNull
    @Positive
    private BigDecimal amount;

    @NotNull
    private String receipt;
}