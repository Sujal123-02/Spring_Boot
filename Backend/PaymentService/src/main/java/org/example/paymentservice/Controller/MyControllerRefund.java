package org.example.paymentservice.Controller;

import jakarta.validation.Valid;
import org.example.paymentservice.Dto.RefundRequest;
import org.example.paymentservice.Dto.RefundResponse;
import org.example.paymentservice.Dto.UpdateRefundStatusRequest;
import org.example.paymentservice.Services.refundService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/refund")
@CrossOrigin(origins = "http://localhost:3000")
public class MyControllerRefund {

    @Autowired
    private refundService refundService;

    @PostMapping("/{paymentId}")
    public ResponseEntity<RefundResponse> requentRefund(@PathVariable UUID paymentId , @Valid @RequestBody RefundRequest req){
        RefundResponse res = this.refundService.requestRefund(paymentId,req);

        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping("/{refundId}")
    public ResponseEntity<RefundResponse> getRefundById(@PathVariable UUID refundId){
        RefundResponse res = this.refundService.getRefundById(refundId);
        return ResponseEntity.status(HttpStatus.OK).body(res);
    }

    @GetMapping("/payment/{paymentId}")
    public ResponseEntity<RefundResponse> getRefundByPaymentId(@PathVariable UUID paymentId){
        RefundResponse res = this.refundService.getRefundByPaymentId(paymentId);
        return ResponseEntity.status(HttpStatus.OK).body(res);
    }

    @PutMapping("/{refundId}/status")
    public ResponseEntity<RefundResponse> updateStatus(@PathVariable UUID refundId , @Valid @RequestBody UpdateRefundStatusRequest request){
        RefundResponse r = this.refundService.updateStatus(refundId,request);
        return ResponseEntity.status(HttpStatus.OK).body(r);
    }

}
