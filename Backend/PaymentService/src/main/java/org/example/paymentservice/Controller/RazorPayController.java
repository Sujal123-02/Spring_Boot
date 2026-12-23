package org.example.paymentservice.Controller;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import org.example.paymentservice.Dao.PaymentDao;
import org.example.paymentservice.Dto.CreateOrderRequest;
import org.example.paymentservice.Dto.VerifyPaymentRequest;
import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;
import org.example.paymentservice.Services.RazorpayService;
import org.example.paymentservice.Services.ledgerService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/razorpay")
@CrossOrigin(origins = "http://localhost:3000")
public class RazorPayController {

    private final RazorpayService razorpayService;
    private final PaymentDao paymentDao;
    private final ledgerService ledgerService;

    public RazorPayController(
            RazorpayService razorpayService,
            PaymentDao paymentDao,
            ledgerService ledgerService
    ) {
        this.razorpayService = razorpayService;
        this.paymentDao = paymentDao;
        this.ledgerService = ledgerService;
    }

    // Create Razorpay Order
    @PostMapping("/create-order")
    public ResponseEntity<?> createOrder(
            @Valid @RequestBody CreateOrderRequest request
    ) throws Exception {

        Map<String, Object> response =
                razorpayService.createOrder(
                        request.getAmount(),
                        request.getReceipt()
                );

        return ResponseEntity.ok(response);
    }

    // Verify Razorpay Payment and persist Payment + Ledger entry
    @PostMapping("/verify-payment")
    @Transactional
    public ResponseEntity<?> verifyPayment(
            @RequestBody VerifyPaymentRequest request
    ) throws Exception {

        boolean verified = razorpayService.verifyPayment(
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature()
        );

        if (!verified) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Payment verification failed")
            );
        }

        Optional<Payment> existingOpt = Optional.empty();
        if (request.getPaymentId() != null) {
            existingOpt = paymentDao.findById(request.getPaymentId());
        } else if (request.getBookingId() != null) {
            existingOpt = paymentDao.findByBookingId(request.getBookingId());
        }

        Payment payment = existingOpt.orElseGet(() -> {
            Payment created = new Payment();
            created.setBookingId(request.getBookingId() != null ? request.getBookingId() : UUID.randomUUID());
            created.setAmount(request.getAmount() != null ? request.getAmount() : BigDecimal.ONE);
            created.setProvider("RAZORPAY");
            created.setPaymentStatus(PaymentStatus.CREATED);
            return created;
        });

        boolean alreadySuccess = payment.getPaymentStatus() == PaymentStatus.SUCCESS;
        if (!alreadySuccess) {
            payment.setProviderReference(request.getRazorpayPaymentId());
            payment.setPaymentStatus(PaymentStatus.SUCCESS);
            payment.setPaidAt(LocalDateTime.now());
            payment = paymentDao.save(payment);
            ledgerService.createPaymentEntry(payment);
        }

        return ResponseEntity.ok(Map.of(
                "message", "Payment verified successfully",
                "paymentId", payment.getPaymentId(),
                "bookingId", payment.getBookingId(),
                "paymentStatus", payment.getPaymentStatus().name()
        ));
    }
}