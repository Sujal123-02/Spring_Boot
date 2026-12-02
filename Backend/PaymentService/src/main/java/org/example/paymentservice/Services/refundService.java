package org.example.paymentservice.Services;

import org.example.paymentservice.Dto.RefundRequest;
import org.example.paymentservice.Dto.RefundResponse;
import org.example.paymentservice.Dto.UpdateRefundStatusRequest;

import java.util.UUID;

public interface refundService {
    RefundResponse requestRefund(UUID paymentId , RefundRequest requent);
    RefundResponse getRefundById(UUID refundId);
    RefundResponse getRefundByPaymentId(UUID paymentId);
    RefundResponse updateStatus(UUID refundId , UpdateRefundStatusRequest statusRequest);
}
