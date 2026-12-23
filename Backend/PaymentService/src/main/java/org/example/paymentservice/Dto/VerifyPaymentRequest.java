package org.example.paymentservice.Dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class VerifyPaymentRequest {
    private String razorpayPaymentId;
    private String razorpayOrderId;
    private String razorpaySignature;
    private UUID paymentId;
    private UUID bookingId;
    private BigDecimal amount;
}
