package org.example.paymentservice.Dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import org.example.paymentservice.Entities.Payment;

import java.math.BigDecimal;

@Data
public class RefundRequest {
    private Payment payment;
    @NotNull
    @Positive
    private BigDecimal amount;
    @NotBlank
    private String reason;
}
