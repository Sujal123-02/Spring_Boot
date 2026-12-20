package org.example.analyticsservice.Dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ExternalPaymentDto {
    private UUID paymentId;
    private UUID bookingId;
    private BigDecimal amount;
    private String paymentStatus;
    private LocalDateTime createdAt;
    private LocalDateTime paidAt;
}
