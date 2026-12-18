package com.springrest.organizer.controller;

import com.springrest.organizer.dto.BankAccountResponse;
import com.springrest.organizer.dto.CreateBankAccountRequest;
import com.springrest.organizer.dto.UpdateBankAccountRequest;
import com.springrest.organizer.service.BankAccountService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/bankaccount")
public class BankAccountController {
    private final BankAccountService bankAccountService;

    public BankAccountController(BankAccountService bankAccountService) {
        this.bankAccountService = bankAccountService;
    }

    @GetMapping("/{bankAccountId}")
    public BankAccountResponse findById(@PathVariable UUID bankAccountId) {
        return bankAccountService.findById(bankAccountId);
    }

    @GetMapping
    public List<BankAccountResponse> findAll() {
        return bankAccountService.findAll();
    }

    @PostMapping
    public BankAccountResponse save(@RequestBody CreateBankAccountRequest  createBankAccountRequest) {
        return bankAccountService.save(createBankAccountRequest);
    }

    @PutMapping("/{bankAccountId}")
    public BankAccountResponse update(@PathVariable UUID bankAccountId, @RequestBody UpdateBankAccountRequest updateBankAccountRequest) {
        return bankAccountService.update(bankAccountId, updateBankAccountRequest);
    }

    @DeleteMapping("/{bankAccountId}")
    public String delete(@PathVariable UUID bankAccountId) {
        return bankAccountService.deleteById(bankAccountId);
    }

    @PatchMapping("/{bankAccountId}/primary")
    public BankAccountResponse makePrimaryAccount(@PathVariable UUID bankAccountId) {
        return bankAccountService.makePrimaryAccount(bankAccountId);
    }

    @GetMapping("/organizer/{organizerId}")
    public List<BankAccountResponse> findByOrganizerId(@PathVariable UUID organizerId) {
        return bankAccountService.findByOrganizerId(organizerId);
    }
}
