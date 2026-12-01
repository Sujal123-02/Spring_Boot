package org.example.paymentservice.Services;

import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;

import java.util.List;
import java.util.UUID;

public interface paymentService {
    Payment createPayment(Payment payment);
    Payment getPaymentById(UUID paymentId);
    Payment getPaymentByBookingId(UUID bookingId);
    List<Payment> getAllPayments();
    Payment updatePaymentStatus(UUID paymentId, PaymentStatus status);


}
