package org.example.paymentservice.Dao;

import org.example.paymentservice.Entities.Ledger;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface LedgerDao extends JpaRepository<Ledger, UUID> {

}
