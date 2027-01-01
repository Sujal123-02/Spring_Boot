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

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class refundServiceImp implements refundService {

    private final RefundDao refundDao;
    private final PaymentDao paymentDao;
    private final ledgerService ledgerService;
    private final RazorpayService razorpayService;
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

        // 1. Validate payment exists, is SUCCESS, and has not already been refunded
        Payment payment = paymentDao.findById(paymentId).orElseThrow(() -> {
            logger.error("Payment not found: {}", paymentId);
            return new NotFoundException("Payment Not found");
        });

        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            throw new DuplicateResourceException("Payment has already been refunded");
        }

        if (payment.getPaymentStatus() != PaymentStatus.SUCCESS) {
            throw new IllegalStateException("Only successful payments can be refunded");
        }

        if (refundDao.existsByPayment_PaymentId(paymentId)) {
            throw new DuplicateResourceException("Refund already exists for this payment");
        }

        // 2. Calculate refundable amount (full payment amount if omitted)
        BigDecimal refundAmount = request.getAmount() != null ? request.getAmount() : payment.getAmount();
        if (refundAmount.compareTo(BigDecimal.ZERO) <= 0 || refundAmount.compareTo(payment.getAmount()) > 0) {
            throw new IllegalArgumentException("Refund amount must be between 0 and payment amount");
        }

        // 3. Record PROCESSING refund while contacting gateway
        Refund refund = new Refund();
        refund.setPayment(payment);
        refund.setAmount(refundAmount);
        refund.setReason(request.getReason());
        refund.setRefundStatus(RefundStatus.PROCESSING);

        payment.setPaymentStatus(PaymentStatus.REFUND_PENDING);
        paymentDao.save(payment);
        Refund savedRefund = this.refundDao.save(refund);

        // 4. Initiate Razorpay refund if this payment has a Razorpay payment reference
        if (payment.getProviderReference() != null && !payment.getProviderReference().isBlank()) {
            try {
                String gatewayRefundId = razorpayService.refundPayment(payment.getProviderReference(), refundAmount);
                logger.info("Razorpay refund succeeded: {}", gatewayRefundId);
            } catch (Exception ex) {
                logger.error("Razorpay refund failed for paymentId {}: {}", paymentId, ex.getMessage());
                savedRefund.setRefundStatus(RefundStatus.FAILED);
                payment.setPaymentStatus(PaymentStatus.SUCCESS);
                paymentDao.save(payment);
                return convertToResponse(this.refundDao.save(savedRefund));
            }
        }

        // 5. Mark SUCCESS, update Payment to REFUNDED, and record DEBIT ledger entry
        savedRefund.setRefundStatus(RefundStatus.SUCCESS);
        payment.setPaymentStatus(PaymentStatus.REFUNDED);
        paymentDao.save(payment);

        Refund completed = this.refundDao.save(savedRefund);
        ledgerService.createRefundEntry(completed);
        logger.info("Refund completed and ledger entry created: {}", completed.getRefundId());
        return convertToResponse(completed);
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
