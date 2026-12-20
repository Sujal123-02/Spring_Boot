package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubWeekendRsvp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClubWeekendRsvpRepository extends JpaRepository<ClubWeekendRsvp, UUID> {
    List<ClubWeekendRsvp> findByClubIdOrderByCreatedAtDesc(UUID clubId);
    Optional<ClubWeekendRsvp> findByClubIdAndUserId(UUID clubId, UUID userId);
    long countByClubId(UUID clubId);
}
