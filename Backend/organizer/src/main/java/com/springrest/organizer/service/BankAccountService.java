package com.springrest.organizer.service;

import com.springrest.organizer.dto.BankAccountResponse;
import com.springrest.organizer.dto.CreateBankAccountRequest;
import com.springrest.organizer.dto.UpdateBankAccountRequest;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

public interface BankAccountService {
    public BankAccountResponse findById(UUID bankAccountId);
    public List<BankAccountResponse> findAll();
    public BankAccountResponse save(CreateBankAccountRequest createBankAccountRequest);
    public BankAccountResponse update(UUID bankAccountId, UpdateBankAccountRequest updateBankAccountRequest);
    public String deleteById(UUID bankAccountId);
    public BankAccountResponse makePrimaryAccount(UUID bankAccountId);
    public List<BankAccountResponse> findByOrganizerId(UUID organizerId);
}
