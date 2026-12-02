package org.example.paymentservice.Dao;

import org.example.paymentservice.Entities.Ledger;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LedgerDao extends JpaRepository<Ledger, UUID> {
    List<Ledger> findByPayment_PaymentId(UUID paymentId);
}
