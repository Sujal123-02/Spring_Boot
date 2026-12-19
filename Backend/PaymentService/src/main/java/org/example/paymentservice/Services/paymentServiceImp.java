package org.example.paymentservice.Services;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.example.paymentservice.Dao.PaymentDao;
import org.example.paymentservice.Dto.CreatePaymentRequest;
import org.example.paymentservice.Dto.PaymentResponse;
import org.example.paymentservice.Dto.UpdatePaymentStatusRequest;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;
import org.example.paymentservice.Exception.DuplicateResourceException;
import org.example.paymentservice.Exception.NotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class paymentServiceImp implements paymentService {

    private final PaymentDao paymentDao;
    private final ledgerService ledgerService;

    private PaymentResponse convertToResponse(Payment payment){

        PaymentResponse response = new PaymentResponse();
        response.setPaymentId(payment.getPaymentId());
        response.setBookingId(payment.getBookingId());
        response.setAmount(payment.getAmount());
        response.setPaymentStatus(payment.getPaymentStatus().name());
        response.setProvider(payment.getProvider());
        response.setProviderReference(payment.getProviderReference());
        response.setCreatedAt(payment.getCreatedAt());
        response.setPaidAt(payment.getPaidAt());

        return response;
    }

    @Override
    @Transactional
    public PaymentResponse createPayment(CreatePaymentRequest request) {
        if(paymentDao.existsByBookingId(request.getBookingId())){
            throw new DuplicateResourceException("Payment exists for this booking");
        }

        Payment payment = new Payment();

        payment.setBookingId(request.getBookingId());
        payment.setAmount(request.getAmount());
        payment.setProvider(request.getProvider());

        payment.setPaymentStatus(PaymentStatus.CREATED);

        Payment savedPayment = paymentDao.save(payment);

        return convertToResponse(savedPayment);
    }

    @Override
    public PaymentResponse getPaymentById(UUID paymentId) {
        Payment p = this.paymentDao.findById(paymentId).orElseThrow(() ->
                new NotFoundException("Payment not found")
        );

        return convertToResponse(p);
    }

    @Override
    public PaymentResponse getPaymentByBookingId(UUID bookingId) {
        Payment p = this.paymentDao.findByBookingId(bookingId).orElseThrow(() ->
                new NotFoundException("Booking not found")
        );

        return convertToResponse(p);
    }

    @Override
    public List<PaymentResponse> getAllPayments() {
        List<Payment> plist = this.paymentDao.findAll();
        return plist.stream().map(this::convertToResponse).toList();
    }

    @Override
    @Transactional
    public PaymentResponse updatePaymentStatus(UUID paymentId,  UpdatePaymentStatusRequest request) {
        Payment p = this.paymentDao.findById(paymentId).orElseThrow(()-> new NotFoundException("Payment not Found"));

        p.setPaymentStatus(request.getPaymentStatus());
        p.setPaidAt(LocalDateTime.now());

        Payment updatePayment = this.paymentDao.save(p);

        if (request.getPaymentStatus() == PaymentStatus.SUCCESS) {
            ledgerService.createPaymentEntry(p);
        }

        return convertToResponse(updatePayment) ;

    }
}
