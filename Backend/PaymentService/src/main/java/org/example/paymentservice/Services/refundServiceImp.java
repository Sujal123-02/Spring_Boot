package org.example.paymentservice.Services;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.example.paymentservice.Dao.PaymentDao;
import org.example.paymentservice.Dao.RefundDao;
import org.example.paymentservice.Dto.RefundRequest;
import org.example.paymentservice.Dto.RefundResponse;
import org.example.paymentservice.Dto.UpdateRefundStatusRequest;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;
import org.example.paymentservice.Entities.Refund;
import org.example.paymentservice.Entities.RefundStatus;
import org.example.paymentservice.Exception.DuplicateResourceException;
import org.example.paymentservice.Exception.NotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class refundServiceImp implements refundService {

    private final RefundDao refundDao;
    private final PaymentDao paymentDao;
    private final ledgerService ledgerService;
    private static final Logger logger = LoggerFactory.getLogger(refundServiceImp.class);

    private RefundResponse convertToResponse(Refund refund){
        RefundResponse res = new RefundResponse();
        res.setRefundId(refund.getRefundId());
        res.setAmount(refund.getAmount());
        res.setPaymentId(refund.getPayment().getPaymentId());
        res.setReason(refund.getReason());
        res.setRefundStatus(refund.getRefundStatus());

        return res;
    }

    @Override
    @Transactional
    public RefundResponse requestRefund(UUID paymentId, RefundRequest request) {
        logger.info("Requesting refund for paymentId: {}", paymentId);

        Payment payment = paymentDao.findById(paymentId).orElseThrow(() -> {
            logger.error("Payment not found: {}", paymentId);
            return new NotFoundException("Payment Not found");
        });

        if (payment.getPaymentStatus() != PaymentStatus.SUCCESS) {
            throw new IllegalStateException("Only successful payments can be refunded");
        }

        if (refundDao.existsByPayment_PaymentId(paymentId)) {
            throw new DuplicateResourceException("Refund already exists for this payment");
        }

        if (request.getAmount().compareTo(payment.getAmount()) > 0) {
            throw new IllegalArgumentException("Refund amount cannot exceed payment amount");
        }

        Refund refund = new Refund();
        refund.setPayment(payment);
        refund.setAmount(request.getAmount());
        refund.setReason(request.getReason());
        refund.setRefundStatus(RefundStatus.SUCCESS);

        payment.setPaymentStatus(PaymentStatus.REFUNDED);
        paymentDao.save(payment);

        Refund r = this.refundDao.save(refund);
        ledgerService.createRefundEntry(r);
        logger.info("Refund completed and ledger entry created: {}", r.getRefundId());
        return convertToResponse(r);
    }

    @Override
    public RefundResponse getRefundById(UUID refundId) {
        logger.info("Fetching refund: {}", refundId);
        Refund refund = this.refundDao.findById(refundId).orElseThrow(() -> {
            logger.error("Refund not found: {}", refundId);
            return new NotFoundException("Refund Not Found");
        });

        return convertToResponse(refund);
    }

    @Override
    public RefundResponse getRefundByPaymentId(UUID paymentId) {
        logger.info("Fetching refund for paymentId: {}", paymentId);
        Refund r = this.refundDao.findByPayment_PaymentId(paymentId).orElseThrow(() -> {
            logger.error("Refund not found for paymentId: {}", paymentId);
            return new NotFoundException("Refund Not found for this payment");
        });
        return convertToResponse(r);
    }

    @Override
    @Transactional
    public RefundResponse updateStatus(UUID refundId, UpdateRefundStatusRequest statusRequest) {
        logger.info("Updating refund {} to {}", refundId, statusRequest.getRefundStatus());
        Refund refund = this.refundDao.findById(refundId).orElseThrow(() -> {
            logger.error("Refund not found: {}", refundId);
            return new NotFoundException("Refund not found");
        });

        if (refund.getRefundStatus() == RefundStatus.SUCCESS) {
            return convertToResponse(refund);
        }

        refund.setRefundStatus(statusRequest.getRefundStatus());
        Refund r = this.refundDao.save(refund);

        Payment payment = r.getPayment();
        if (statusRequest.getRefundStatus() == RefundStatus.SUCCESS) {
            payment.setPaymentStatus(PaymentStatus.REFUNDED);
            paymentDao.save(payment);
            ledgerService.createRefundEntry(r);
            logger.info("Ledger entry created for refund: {}", refundId);
        } else if (statusRequest.getRefundStatus() == RefundStatus.FAILED) {
            payment.setPaymentStatus(PaymentStatus.SUCCESS);
            paymentDao.save(payment);
        }

        return convertToResponse(r);
    }
}
