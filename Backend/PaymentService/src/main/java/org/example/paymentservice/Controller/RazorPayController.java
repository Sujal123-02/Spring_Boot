package org.example.paymentservice.Controller;

import jakarta.validation.Valid;
import org.example.paymentservice.Dto.CreateOrderRequest;
import org.example.paymentservice.Dto.VerifyPaymentRequest;
import org.example.paymentservice.Services.RazorpayService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/razorpay")
public class RazorPayController {

    private final RazorpayService razorpayService;

    public RazorPayController(RazorpayService razorpayService) {
        this.razorpayService = razorpayService;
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

    // Verify Razorpay Payment
    @PostMapping("/verify-payment")
    public ResponseEntity<?> verifyPayment(
            @RequestBody VerifyPaymentRequest request
    ) throws Exception {

        boolean verified = razorpayService.verifyPayment(
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature()
        );

        if (verified) {
            return ResponseEntity.ok(
                    Map.of("message", "Payment verified successfully")
            );
        }

        return ResponseEntity.badRequest().body(
                Map.of("message", "Payment verification failed")
        );
    }
}