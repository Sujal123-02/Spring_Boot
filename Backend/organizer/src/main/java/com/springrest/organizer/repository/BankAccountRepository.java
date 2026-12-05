package com.springrest.organizer.repository;

import com.springrest.organizer.entities.BankAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface BankAccountRepository extends JpaRepository<BankAccount, UUID> {
    boolean existsByAccountNumber(String accountNumber);
    boolean existsByUpiId(String upiId);
    List<BankAccount> findAllByOrganizer_OrganizerId(UUID organizerId);
}
