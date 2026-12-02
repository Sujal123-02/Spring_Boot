package org.example.paymentservice.Controller;

import org.example.paymentservice.Dto.CreatePaymentRequest;
import org.example.paymentservice.Dto.PaymentResponse;
import org.example.paymentservice.Dto.UpdatePaymentStatusRequest;
import org.example.paymentservice.Services.paymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/payment")
public class MyControllerPayment {

    @Autowired
    private paymentService paymentService;

    @PostMapping
    public ResponseEntity<PaymentResponse> createPayment(@RequestBody CreatePaymentRequest req){
        PaymentResponse res = this.paymentService.createPayment(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable UUID paymentId) {

//        Payment payment = paymentService.getPaymentById(paymentId);

        return ResponseEntity.ok(paymentService.getPaymentById(paymentId));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentResponse> getByBooking(@PathVariable UUID bookingId){
//        Payment payment = paymentService.getPaymentByBookingId(bookingId);

        return new ResponseEntity<>(paymentService.getPaymentByBookingId(bookingId),HttpStatus.OK);
    }

    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getAllPayments(){
        List<PaymentResponse> paymentsList = paymentService.getAllPayments();
        return ResponseEntity.ok(paymentsList);
//        throw new NotFoundException("Something went wrong while fetching payments");
    }


    @PutMapping("/{paymentId}/status")
    public ResponseEntity<PaymentResponse> updateStatus(@PathVariable UUID paymentId , @RequestParam UpdatePaymentStatusRequest req){
        PaymentResponse p = paymentService.updatePaymentStatus(paymentId,req);
        return ResponseEntity.ok(p);
    }
}
