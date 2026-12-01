package org.example.paymentservice.Services;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.example.paymentservice.Dao.PaymentDao;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;
import org.example.paymentservice.Exception.NotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class paymentServiceImp implements paymentService {

    @Autowired
    private final PaymentDao paymentDao;


    @Override
    @Transactional
    public Payment createPayment(Payment payment) {
        if(paymentDao.existsByBookingId(payment.getBookingId())){
            throw new RuntimeException("Payment exists for this booking");
        }
        return this.paymentDao.save(payment);
    }

    @Override
    public Payment getPaymentById(UUID paymentId) {
        return this.paymentDao.findById(paymentId).orElseThrow(() ->
                new NotFoundException("Payment not found")
        );
    }

    @Override
    public Payment getPaymentByBookingId(UUID bookingId) {
        return this.paymentDao.findByBookingId(bookingId).orElseThrow(() ->
                new NotFoundException("Booking not found")
        );
    }

    @Override
    public List<Payment> getAllPayments() {
        return this.paymentDao.findAll();
    }

    @Override
    @Transactional
    public Payment updatePaymentStatus(UUID paymentId, PaymentStatus status) {
        Payment p = this.paymentDao.findById(paymentId).orElseThrow(()-> new NotFoundException("Payment not Found"));

        p.setPaymentStatus(status);


        return this.paymentDao.save(p);
    }
}
