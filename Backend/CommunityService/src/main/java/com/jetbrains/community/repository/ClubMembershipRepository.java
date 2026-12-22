package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubMembership;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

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

    @Query("SELECT m.clubId, COUNT(m) FROM ClubMembership m WHERE UPPER(m.status) = 'PENDING' GROUP BY m.clubId")
    List<Object[]> countPendingGroupedByClub();
}
