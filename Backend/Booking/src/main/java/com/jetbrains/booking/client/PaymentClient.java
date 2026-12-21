package com.jetbrains.booking.client;

import com.jetbrains.booking.DTO.external.PaymentRequestDto;
import com.jetbrains.booking.DTO.external.PaymentResponseDto;
import com.jetbrains.booking.DTO.external.RefundRequestDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@FeignClient(name = "PaymentService", url = "${services.payment.url:http://localhost:9006}")
public interface PaymentClient {

    @PostMapping("/payment")
    PaymentResponseDto createPayment(@RequestBody PaymentRequestDto request);

    @GetMapping("/payment/booking/{bookingId}")
    PaymentResponseDto getPaymentByBookingId(@PathVariable("bookingId") UUID bookingId);

    @PostMapping("/refund/{paymentId}")
    Object requestRefund(@PathVariable("paymentId") UUID paymentId, @RequestBody RefundRequestDto request);
}