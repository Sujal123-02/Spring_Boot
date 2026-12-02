package org.example.paymentservice.Dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.example.paymentservice.Entities.RefundStatus;

@Data
public class UpdateRefundStatusRequest {
    @NotNull
    private RefundStatus refundStatus;
}
