package org.example.paymentservice.Dao;

import org.example.paymentservice.Entities.Refund;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RefundDao extends JpaRepository<Refund , UUID> {
    Optional<Refund> findByPayment_PaymentId(UUID paymentId);
    List<Refund> findAllByPayment_PaymentId(UUID paymentId);
    boolean existsByPayment_PaymentId(UUID paymentId);
}
