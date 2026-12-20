package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubMembership;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClubMembershipRepository extends JpaRepository<ClubMembership, UUID> {
    List<ClubMembership> findByUserId(UUID userId);
    List<ClubMembership> findByClubId(UUID clubId);
    List<ClubMembership> findByClubIdAndStatusOrderByJoinedAtAsc(UUID clubId, String status);
    List<ClubMembership> findByStatusOrderByJoinedAtDesc(String status);
    Optional<ClubMembership> findByClubIdAndUserId(UUID clubId, UUID userId);
    boolean existsByClubIdAndUserIdAndStatus(UUID clubId, UUID userId, String status);
    long countByClubIdAndStatus(UUID clubId, String status);
}
