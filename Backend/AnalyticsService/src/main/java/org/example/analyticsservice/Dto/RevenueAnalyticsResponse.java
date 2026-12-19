package org.example.analyticsservice.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueAnalyticsResponse {
    private BigDecimal totalSuccessfulPaymentAmount;
    private BigDecimal totalRefundedAmount;
    private BigDecimal netRevenue;
    private Map<String, BigDecimal> revenueTrends;
}
