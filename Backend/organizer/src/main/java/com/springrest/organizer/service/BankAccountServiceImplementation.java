package com.springrest.organizer.service;

import com.springrest.organizer.dto.BankAccountResponse;
import com.springrest.organizer.dto.CreateBankAccountRequest;
import com.springrest.organizer.dto.UpdateBankAccountRequest;
import com.springrest.organizer.entities.BankAccount;
import com.springrest.organizer.entities.Organizer;
import com.springrest.organizer.enums.OrganizerStatus;
import com.springrest.organizer.enums.VerificationStatus;
import com.springrest.organizer.exceptionHandling.BankAccountNotFoundException;
import com.springrest.organizer.exceptionHandling.DuplicateAccountNumberException;
import com.springrest.organizer.exceptionHandling.DuplicateUpiIdException;
import com.springrest.organizer.exceptionHandling.OrganizerNotFoundException;
import com.springrest.organizer.repository.BankAccountRepository;
import com.springrest.organizer.repository.OrganizerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class BankAccountServiceImplementation implements BankAccountService {
    private final BankAccountRepository bankAccountRepository;
    private final OrganizerRepository organizerRepository;

    BankAccountServiceImplementation(BankAccountRepository bankAccountRepository, OrganizerRepository organizerRepository) {
        this.bankAccountRepository = bankAccountRepository;
        this.organizerRepository = organizerRepository;
    }

    private BankAccountResponse bankAccountToBankAccountResponse(BankAccount bankAccount) {
        BankAccountResponse bankAccountResponse = new BankAccountResponse();
        bankAccountResponse.setBankAccountId(bankAccount.getBankAccountId());
        bankAccountResponse.setOrganizerId(bankAccount.getOrganizer().getOrganizerId());
        bankAccountResponse.setAccountHolderName(bankAccount.getAccountHolderName());
        bankAccountResponse.setAccountNumber(bankAccount.getAccountNumber());
        bankAccountResponse.setIfsc(bankAccount.getIfsc());
        bankAccountResponse.setUpiId(bankAccount.getUpiId());
        bankAccountResponse.setPrimary(bankAccount.isPrimary());
        bankAccountResponse.setVerificationStatus(bankAccount.getVerificationStatus());
        bankAccountResponse.setCreatedAt(bankAccount.getCreatedAt());
        return bankAccountResponse;
    }

    @Override
    public BankAccountResponse findById(UUID bankAccountId) {
        BankAccount bankAccount = bankAccountRepository.findById(bankAccountId).orElseThrow(() -> new BankAccountNotFoundException("Bank account with id: " + bankAccountId + " not found"));
        if (bankAccount.getOrganizer().getOrganizerStatus().equals(OrganizerStatus.INACTIVE)) {
            throw new BankAccountNotFoundException("Bank account with id: " + bankAccountId + " not found");
        }
        return bankAccountToBankAccountResponse(bankAccount);
    }

    @Override
    public List<BankAccountResponse> findAll() {
        List<BankAccount> bankAccounts = bankAccountRepository.findAll();
        List<BankAccountResponse> bankAccountResponseList = new ArrayList<>();
        for (BankAccount bankAccount : bankAccounts) {
            if (bankAccount.getOrganizer().getOrganizerStatus().equals(OrganizerStatus.ACTIVE)) {
                bankAccountResponseList.add(bankAccountToBankAccountResponse(bankAccount));
            }
        }
        return bankAccountResponseList;
    }

    @Override
    @Transactional
    public BankAccountResponse save(CreateBankAccountRequest createBankAccountRequest) {
        if (createBankAccountRequest.getAccountHolderName() == null || createBankAccountRequest.getAccountHolderName().isBlank()) {
            throw new IllegalArgumentException("Account holder name is required");
        }
        if (createBankAccountRequest.getAccountNumber() == null || createBankAccountRequest.getAccountNumber().isBlank()) {
            throw new IllegalArgumentException("Account number is required");
        }
        if (createBankAccountRequest.getIfsc() == null || createBankAccountRequest.getIfsc().isBlank()) {
            throw new IllegalArgumentException("IFSC is required");
        }
        if (bankAccountRepository.existsByAccountNumber(createBankAccountRequest.getAccountNumber().trim())) {
            throw new DuplicateAccountNumberException("Account number already exists");
        }
        if (createBankAccountRequest.getUpiId() != null && !createBankAccountRequest.getUpiId().isBlank() && bankAccountRepository.existsByUpiId(createBankAccountRequest.getUpiId().trim())) {
            throw new DuplicateUpiIdException("Upi id already exists");
        }
        BankAccount bankAccount = new BankAccount();
        if (createBankAccountRequest.getOrganizerId() == null) {
            throw new IllegalArgumentException("Organizer id is required");
        }
        bankAccount.setOrganizer(organizerRepository.findById(createBankAccountRequest.getOrganizerId()).orElseThrow(() -> new OrganizerNotFoundException("Organizer with id: " + createBankAccountRequest.getOrganizerId() + " not found")));
        if (bankAccount.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with id: " + createBankAccountRequest.getOrganizerId() + " not found");
        }
        bankAccount.setAccountHolderName(createBankAccountRequest.getAccountHolderName().trim());
        bankAccount.setAccountNumber(createBankAccountRequest.getAccountNumber().trim());
        bankAccount.setIfsc(createBankAccountRequest.getIfsc().trim());
        if (createBankAccountRequest.getUpiId() != null && !createBankAccountRequest.getUpiId().isBlank()) {
            bankAccount.setUpiId(createBankAccountRequest.getUpiId().trim());
        }
//        if (createBankAccountRequest.isPrimary()) {
//            clearExistingPrimary(createBankAccountRequest.getOrganizerId());
//        }
//        bankAccount.setPrimary(createBankAccountRequest.isPrimary());
        List<BankAccount> bankAccounts = bankAccountRepository.findAllByOrganizer_OrganizerId(createBankAccountRequest.getOrganizerId());
        if (bankAccounts.isEmpty()) {
            bankAccount.setPrimary(true);
        } else {
            if (createBankAccountRequest.isPrimary()) {
                for (BankAccount bankAcc : bankAccounts) {
                    if (bankAcc.isPrimary()) {
                        bankAcc.setPrimary(false);
                        bankAccountRepository.save(bankAcc);
                    }
                }
                bankAccount.setPrimary(true);
            } else {
                bankAccount.setPrimary(false);
            }
        }
        return bankAccountToBankAccountResponse(bankAccountRepository.saveAndFlush(bankAccount));
    }

    @Override
    @Transactional
    public BankAccountResponse update(UUID bankAccountId, UpdateBankAccountRequest updateBankAccountRequest) {

        if (updateBankAccountRequest.getAccountHolderName() == null ||  updateBankAccountRequest.getAccountHolderName().isBlank()) {
            throw new IllegalArgumentException("Account holder name is required");
        }
        if (updateBankAccountRequest.getAccountNumber() == null ||  updateBankAccountRequest.getAccountNumber().isBlank()) {
            throw new IllegalArgumentException("Account number is required");
        }
        if (updateBankAccountRequest.getIfsc() == null ||  updateBankAccountRequest.getIfsc().isBlank()) {
            throw new IllegalArgumentException("IFSC is required");
        }
        BankAccount bankAccount = bankAccountRepository.findById(bankAccountId).orElseThrow(() -> new BankAccountNotFoundException("Account with id: " + bankAccountId + " not found"));
        if (bankAccount.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with bank Account Id: " + bankAccountId + " no longer exists");
        }
        if (!bankAccount.getAccountHolderName().equals(updateBankAccountRequest.getAccountHolderName().trim())) {
            bankAccount.setAccountHolderName(updateBankAccountRequest.getAccountHolderName().trim());
        }
        if (!bankAccount.getAccountNumber().equals(updateBankAccountRequest.getAccountNumber().trim())) {
            if (bankAccountRepository.existsByAccountNumber(updateBankAccountRequest.getAccountNumber().trim())) {
                throw new DuplicateAccountNumberException("Account number already exists");
            }
            bankAccount.setAccountNumber(updateBankAccountRequest.getAccountNumber().trim());
            bankAccount.setVerificationStatus(VerificationStatus.PENDING);
        }
        if (!bankAccount.getIfsc().equals(updateBankAccountRequest.getIfsc().trim())) {
            bankAccount.setIfsc(updateBankAccountRequest.getIfsc().trim());
            bankAccount.setVerificationStatus(VerificationStatus.PENDING);
        }
        if (updateBankAccountRequest.getUpiId() != null && !updateBankAccountRequest.getUpiId().isBlank()) {
            String newUpi = updateBankAccountRequest.getUpiId().trim();
            if (!newUpi.equals(bankAccount.getUpiId())) {
                if (bankAccountRepository.existsByUpiId(newUpi)) {
                    throw new DuplicateUpiIdException("Upi id already exists");
                }
                bankAccount.setUpiId(newUpi);
            }
        }
        return bankAccountToBankAccountResponse(bankAccountRepository.saveAndFlush(bankAccount));
    }

    @Override
    @Transactional
    public String deleteById(UUID bankAccountId) {
        BankAccount bankAccount = bankAccountRepository.findById(bankAccountId).orElseThrow(() -> new BankAccountNotFoundException("Account with id: " + bankAccountId + " not found"));

        if (bankAccount.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with bank Account id: " + bankAccountId + " no longer exists");
        }
        if (bankAccount.isPrimary()) {
            throw new IllegalArgumentException("Cannot delete primary account");
        }
        bankAccountRepository.delete(bankAccount);
        return "Successfully deleted account";
    }

    @Override
    @Transactional
    public BankAccountResponse makePrimaryAccount(UUID bankAccountId) {
        BankAccount bankAccount = bankAccountRepository.findById(bankAccountId).orElseThrow(() -> new BankAccountNotFoundException("Account with id: " + bankAccountId + " not found"));
        if (bankAccount.isPrimary()) {
            throw new IllegalArgumentException("This Account is already primary Account");
        }
        List<BankAccount> bankAccounts = bankAccountRepository.findAllByOrganizer_OrganizerId(bankAccount.getOrganizer().getOrganizerId());
        for (BankAccount bankAcc : bankAccounts) {
            if (bankAcc.isPrimary()) {
                bankAcc.setPrimary(false);
                bankAccountRepository.save(bankAcc);
            }
        }
        bankAccount.setPrimary(true);

        return bankAccountToBankAccountResponse(bankAccountRepository.saveAndFlush(bankAccount));
    }

    @Override
    public List<BankAccountResponse> findByOrganizerId(UUID organizerId) {
         Organizer organizer =  organizerRepository.findById(organizerId).orElseThrow(() -> new OrganizerNotFoundException("Organizer with id: " + organizerId + " not found"));
         if (organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
             throw new OrganizerNotFoundException("Organizer with id: " + organizerId + " not found");
         }
        List<BankAccount> bankAccounts = bankAccountRepository.findAllByOrganizer_OrganizerId(organizerId);
        List<BankAccountResponse> bankAccountResponses = new ArrayList<>();
        for (BankAccount bankAcc : bankAccounts) {
            bankAccountResponses.add(bankAccountToBankAccountResponse(bankAcc));
        }
        return bankAccountResponses;
    }
}
