package com.jetbrains.booking.Repository;

import com.jetbrains.booking.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, UUID> {

    Optional<Ticket> findByBookingId(UUID bookingId);

    Optional<Ticket> findByQrToken(String qrToken);

    Optional<Ticket> findByPassCodeIgnoreCase(String passCode);

    Optional<Ticket> findByQrTokenOrPassCodeIgnoreCase(String qrToken, String passCode);

    boolean existsByBookingId(UUID bookingId);

    @Modifying
    @Query("UPDATE Ticket t SET t.ticketStatus = com.jetbrains.booking.enums.TicketStatus.USED, " +
           "t.checkedInAt = :checkedInAt " +
           "WHERE (t.qrToken = :code OR UPPER(t.passCode) = UPPER(:code)) " +
           "AND t.ticketStatus = com.jetbrains.booking.enums.TicketStatus.VALID")
    int markTicketUsedIfValid(@Param("code") String code, @Param("checkedInAt") LocalDateTime checkedInAt);
}
