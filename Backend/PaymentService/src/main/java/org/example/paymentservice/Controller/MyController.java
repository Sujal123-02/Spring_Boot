package org.example.paymentservice.Controller;

import org.example.paymentservice.Entities.Payment;
import org.example.paymentservice.Entities.PaymentStatus;
import org.example.paymentservice.Exception.NotFoundException;
import org.example.paymentservice.Services.paymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/payment")
public class MyController {

    @Autowired
    private paymentService paymentService;

    @PostMapping
    public ResponseEntity<Payment> createPayment(@RequestBody Payment payment){
        Payment p = this.paymentService.createPayment(payment);
        return new ResponseEntity<>(p , HttpStatus.CREATED);
    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<Payment> getPaymentById(@PathVariable UUID paymentId) {

        Payment payment = paymentService.getPaymentById(paymentId);

        return ResponseEntity.ok(payment);
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<Payment> getByBooking(@PathVariable UUID bookingId){
        Payment payment = paymentService.getPaymentByBookingId(bookingId);

        return new ResponseEntity<>(payment,HttpStatus.OK);
    }

    @GetMapping
    public ResponseEntity<List<Payment>> getAllPayments(){
        List<Payment> payments = paymentService.getAllPayments();
        return ResponseEntity.ok(payments);
//        throw new NotFoundException("Something went wrong while fetching payments");
    }


    @PutMapping("/{paymentId}/status")
    public ResponseEntity<Payment> updateStatus(@PathVariable UUID paymentId , @RequestParam PaymentStatus paymentStatus){
        Payment p = paymentService.updatePaymentStatus(paymentId,paymentStatus);
        return ResponseEntity.ok(p);
    }
}
