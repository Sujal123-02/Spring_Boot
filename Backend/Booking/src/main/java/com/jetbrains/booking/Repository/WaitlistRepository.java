package com.jetbrains.booking.Repository;

import com.jetbrains.booking.entity.Waitlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WaitlistRepository extends JpaRepository<Waitlist, UUID> {
    List<Waitlist> findBySessionIdOrderByPositionAsc(UUID sessionId);
}
