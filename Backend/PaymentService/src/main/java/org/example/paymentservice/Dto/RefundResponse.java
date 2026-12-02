package org.example.paymentservice.Dto;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.RefundStatus;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class RefundResponse {
    private UUID refundId;
    private Payment payment;
    private BigDecimal amount;
    private RefundStatus refundStatus;
    private String reason;
}
