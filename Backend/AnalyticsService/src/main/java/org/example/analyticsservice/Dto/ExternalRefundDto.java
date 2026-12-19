package org.example.analyticsservice.Dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ExternalRefundDto {
    private UUID refundId;
    private UUID paymentId;
    private BigDecimal amount;
    private String refundStatus;
}
