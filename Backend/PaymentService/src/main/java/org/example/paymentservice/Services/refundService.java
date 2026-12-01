package org.example.paymentservice.Services;

import org.example.paymentservice.Entities.Refund;
import org.example.paymentservice.Entities.RefundStatus;

import java.util.UUID;

public interface refundService {
    Refund requestRefund(UUID paymentId , Refund refund);
    Refund getRefundById(UUID refundId);
    Refund getRefundByPaymentId(UUID paymentId);
    Refund updateStatus(UUID refundId , RefundStatus refundStatus);
}
