package org.example.paymentservice.Services;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.example.paymentservice.Dao.PaymentDao;
import org.example.paymentservice.Dao.RefundDao;
import org.example.paymentservice.Dto.RefundRequest;
import org.example.paymentservice.Dto.RefundResponse;
import org.example.paymentservice.Dto.UpdateRefundStatusRequest;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.Refund;
import org.example.paymentservice.Entities.RefundStatus;
import org.example.paymentservice.Exception.NotFoundException;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class refundServiceImp implements refundService {

    private final RefundDao refundDao;
    private final PaymentDao paymentDao;

    private RefundResponse convertToResponse(Refund refund){
        RefundResponse res = new RefundResponse();
        res.setRefundId(refund.getRefundId());
        res.setAmount(refund.getAmount());
        res.setPayment(refund.getPayment());
        res.setReason(refund.getReason());
        res.setRefundStatus(refund.getRefundStatus());

        return res;
    }

    @Override
    @Transactional
    public RefundResponse requestRefund(UUID paymentId, RefundRequest request) {

        Payment payment = paymentDao.findById(paymentId).orElseThrow(()->new NotFoundException("Payment Not found"));

        Refund refund = new Refund();

        refund.setPayment(payment);
        refund.setAmount(request.getAmount());
        refund.setReason(request.getReason());
        refund.setRefundStatus(RefundStatus.REQUESTED);

        Refund r = this.refundDao.save(refund);
        return convertToResponse(r);
    }

    @Override
    public RefundResponse getRefundById(UUID refundId) {
        Refund refund = this.refundDao.findById(refundId).orElseThrow(()->new NotFoundException("Refund Not Found"));

        return convertToResponse(refund);
    }

    @Override
    public RefundResponse getRefundByPaymentId(UUID paymentId) {
        Refund r = this.refundDao.findByPayment_PaymentId(paymentId).orElseThrow(()->new NotFoundException("Refund Not found for this payment"));
        return convertToResponse(r);
    }

    @Override
    @Transactional
    public RefundResponse updateStatus(UUID refundId, UpdateRefundStatusRequest statusRequest) {
        Refund refund = this.refundDao.findById(refundId).orElseThrow(()->new NotFoundException("Refund not found"));

        refund.setRefundStatus(statusRequest.getRefundStatus());
        Refund r = this.refundDao.save(refund);
        return convertToResponse(r);
    }
}
