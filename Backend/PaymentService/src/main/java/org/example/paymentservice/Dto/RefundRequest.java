package org.example.paymentservice.Dto;

import lombok.Data;
import org.example.paymentservice.Entities.Payment;

import java.math.BigDecimal;

@Data
public class RefundRequest {
    private Payment payment;
    private BigDecimal amount;
    private String reason;
}
