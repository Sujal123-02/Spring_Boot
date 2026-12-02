package org.example.paymentservice.Controller;

import org.example.paymentservice.Dto.LedgerResponse;
import org.example.paymentservice.Entities.Ledger;
import org.example.paymentservice.Services.ledgerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/ledger")
public class MyControllerLedger {
    @Autowired
    private ledgerService ledgerService;

    @GetMapping("/{ledgerId}")
    public ResponseEntity<LedgerResponse> getById(@PathVariable UUID ledgerId){
        return ResponseEntity.status(HttpStatus.OK).body(this.ledgerService.getLedgerById(ledgerId));
    }

    @GetMapping("/payment/{paymentID}")
    public  ResponseEntity<List<LedgerResponse>> getByPaymentId(@PathVariable UUID paymentId){
        return ResponseEntity.status(HttpStatus.OK).body(this.ledgerService.getLedgerByPaymentId(paymentId));
    }

    @GetMapping
    public ResponseEntity<List<LedgerResponse>> getAll(){
        return ResponseEntity.status(HttpStatus.OK).body(this.ledgerService.getAllLedgerEntries());
    }
}
