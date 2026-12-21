package com.jetbrains.booking.DTO.external;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRequestDto {
    private UUID bookingId;
    private BigDecimal amount;
    private String provider; // e.g. "RAZORPAY" or "UPI"
}