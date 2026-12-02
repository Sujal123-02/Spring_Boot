package org.example.paymentservice.Dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class LedgerResponse {
    private UUID ledgerId;
    private UUID paymentId;
    private String entryType;
    private BigDecimal debit;
    private BigDecimal credit;
    private BigDecimal balance;
    private LocalDateTime createdAt;
}
