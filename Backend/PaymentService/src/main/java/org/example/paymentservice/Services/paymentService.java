package org.example.paymentservice.Services;

import org.example.paymentservice.Dto.CreatePaymentRequest;
import org.example.paymentservice.Dto.PaymentResponse;
import org.example.paymentservice.Dto.UpdatePaymentStatusRequest;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;

import java.util.List;
import java.util.UUID;

public interface paymentService {
    PaymentResponse createPayment(CreatePaymentRequest req);
    PaymentResponse getPaymentById(UUID paymentId);
    PaymentResponse getPaymentByBookingId(UUID bookingId);
    List<PaymentResponse> getAllPayments();
    PaymentResponse updatePaymentStatus(UUID paymentId, UpdatePaymentStatusRequest status);


}
