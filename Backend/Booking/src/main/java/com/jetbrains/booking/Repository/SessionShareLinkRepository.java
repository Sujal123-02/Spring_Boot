package com.jetbrains.booking.Repository;

import com.jetbrains.booking.entity.SessionShareLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SessionShareLinkRepository extends JpaRepository<SessionShareLink, UUID> {
    Optional<SessionShareLink> findByShareToken(String shareToken);
}
