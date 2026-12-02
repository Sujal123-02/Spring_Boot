package org.example.paymentservice.Services;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.example.paymentservice.Dao.LedgerDao;
import org.example.paymentservice.Dao.RefundDao;
import org.example.paymentservice.Dto.LedgerResponse;
import org.example.paymentservice.Dto.RefundResponse;
import org.example.paymentservice.Entities.EntryType;
import org.example.paymentservice.Entities.Ledger;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.Refund;
import org.example.paymentservice.Exception.NotFoundException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ledgerServiceImp implements ledgerService {

    private final LedgerDao ledgerDao;


    private LedgerResponse convertToResponse(Ledger ledger){
        LedgerResponse res = new LedgerResponse();

        res.setLedgerId(ledger.getLedgerId());
        res.setPaymentId(ledger.getPayment().getPaymentId());
        res.setBalance(ledger.getBalance());
        res.setCredit(ledger.getCredit());
        res.setDebit(ledger.getDebit());
        res.setCreatedAt(ledger.getCreatedAt());
        res.setEntryType(ledger.getEntryType().name());

        return res;
    }

    @Override
    public LedgerResponse getLedgerById(UUID ledgerId) {
        Ledger l = this.ledgerDao.findById(ledgerId).orElseThrow(()->new NotFoundException("Ledger Not Found"));
        return convertToResponse(l);
    }

    @Override
    public List<LedgerResponse> getLedgerByPaymentId(UUID paymentId) {
        List<Ledger> llist = this.ledgerDao.findByPayment_PaymentId(paymentId);
        return llist.stream().map(this::convertToResponse).toList();
    }

    @Override
    public List<LedgerResponse> getAllLedgerEntries() {
        List<Ledger> llist = this.ledgerDao.findAll();
        return llist.stream().map(this::convertToResponse).toList();
    }

    @Override
    public void createRefundEntry(Refund refund) {
        Ledger ledger = new Ledger();

        ledger.setPayment(refund.getPayment());
        ledger.setEntryType(EntryType.DEBIT);
        ledger.setDebit(refund.getAmount());
        ledger.setCredit(BigDecimal.ZERO);
        ledger.setBalance(refund.getPayment().getAmount().subtract(refund.getAmount()));

        this.ledgerDao.save(ledger);
    }

    @Override
    public void createPaymentEntry(Payment payment) {
        Ledger ledger = new Ledger();

        ledger.setPayment(payment);
        ledger.setEntryType(EntryType.CREDIT);
        ledger.setCredit(payment.getAmount());
        ledger.setDebit(BigDecimal.ZERO);
        ledger.setBalance(payment.getAmount());

        this.ledgerDao.save(ledger);
    }
}
