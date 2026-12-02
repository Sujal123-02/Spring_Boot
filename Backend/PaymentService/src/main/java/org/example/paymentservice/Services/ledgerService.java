package org.example.paymentservice.Services;

import org.example.paymentservice.Dto.LedgerResponse;
import org.example.paymentservice.Entities.Ledger;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.Refund;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface ledgerService {


    LedgerResponse getLedgerById(UUID ledgerId);
    List<LedgerResponse> getLedgerByPaymentId(UUID paymentId);
    List<LedgerResponse> getAllLedgerEntries();

    void createPaymentEntry(Payment payment);
    void createRefundEntry(Refund refund);


}
