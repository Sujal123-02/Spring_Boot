package org.example.paymentservice.Services;

import org.example.paymentservice.Entities.Ledger;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface ledgerService {


    Ledger createLedgerEntry(Ledger ledger);
    Ledger getLedgerById(UUID ledgerId);
    List<Ledger> getLedgerByPaymentId(UUID paymentId);
    List<Ledger> getAllLedgerEntries();
    BigDecimal calculateBalance(UUID paymentId);
}
