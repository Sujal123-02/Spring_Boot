package org.example.paymentservice.Dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.example.paymentservice.Entities.PaymentStatus;

@Data
public class UpdatePaymentStatusRequest {
    @NotNull
    private PaymentStatus paymentStatus;
}
