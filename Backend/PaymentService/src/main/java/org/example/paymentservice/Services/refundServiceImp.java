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
import java.util.Comparator;
import java.util.List;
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

        Payment payment = paymentDao.findById(paymentId).orElseThrow(() -> {
            logger.error("Payment not found: {}", paymentId);
            return new NotFoundException("Payment Not found");
        });

        if (payment.getPaymentStatus() != PaymentStatus.SUCCESS) {
            throw new IllegalStateException("Only successful payments can be refunded");
        }

        List<Refund> existingRefunds = refundDao.findAllByPayment_PaymentId(paymentId);
        BigDecimal alreadyRefunded = existingRefunds.stream()
                .filter(rf -> rf.getRefundStatus() == RefundStatus.SUCCESS && rf.getAmount() != null)
                .map(Refund::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (alreadyRefunded.compareTo(payment.getAmount()) >= 0) {
            throw new DuplicateResourceException("Payment has already been fully refunded");
        }

        BigDecimal remainingRefundable = payment.getAmount().subtract(alreadyRefunded);
        if (request.getAmount().compareTo(remainingRefundable) > 0) {
            throw new IllegalArgumentException(
                    "Refund amount cannot exceed remaining refundable balance of ₹" + remainingRefundable);
        }

        // Trigger actual refund on Razorpay before marking SUCCESS locally
        if ("RAZORPAY".equalsIgnoreCase(payment.getProvider())) {
            try {
                String rzRefundId = razorpayService.createRefund(payment.getProviderReference(), request.getAmount());
                logger.info("Razorpay refund created: {}", rzRefundId);
            } catch (Exception ex) {
                throw new IllegalStateException("Razorpay refund failed: " + ex.getMessage(), ex);
            }
        }

        Refund refund = new Refund();
        refund.setPayment(payment);
        refund.setAmount(request.getAmount());
        refund.setReason(request.getReason());
        refund.setRefundStatus(RefundStatus.SUCCESS);

        BigDecimal totalRefunded = alreadyRefunded.add(request.getAmount());
        if (totalRefunded.compareTo(payment.getAmount()) >= 0) {
            payment.setPaymentStatus(PaymentStatus.REFUNDED);
            paymentDao.save(payment);
        }

        Refund r = this.refundDao.save(refund);
        ledgerService.createRefundEntry(r);
        logger.info("Refund completed and ledger entry created: {} (total refunded {} of {})",
                r.getRefundId(), totalRefunded, payment.getAmount());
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
        List<Refund> list = this.refundDao.findAllByPayment_PaymentId(paymentId);
        if (list.isEmpty()) {
            logger.error("Refund not found for paymentId: {}", paymentId);
            throw new NotFoundException("Refund Not found for this payment");
        }
        Refund r = list.stream()
                .max(Comparator.comparing(Refund::getRefundId))
                .orElse(list.get(0));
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
