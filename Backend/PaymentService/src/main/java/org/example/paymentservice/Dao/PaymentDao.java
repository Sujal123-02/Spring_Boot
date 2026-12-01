package org.example.paymentservice.Dao;

import org.example.paymentservice.Entities.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PaymentDao extends JpaRepository<Payment, UUID> {
    boolean existsByBookingId(UUID bookingId);
    Optional<Payment> findByBookingId(UUID bookingId);
}
