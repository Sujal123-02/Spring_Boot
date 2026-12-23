package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubPost;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ClubPostRepository extends JpaRepository<ClubPost, UUID> {
    List<ClubPost> findByClubIdOrderByIsPinnedDescCreatedAtDesc(UUID clubId);
    List<ClubPost> findByClubIdAndTagIgnoreCaseOrderByIsPinnedDescCreatedAtDesc(UUID clubId, String tag);
    List<ClubPost> findByClubIdInOrderByCreatedAtDesc(Collection<UUID> clubIds, Pageable pageable);

    @Query("SELECT p.clubId, COUNT(p) FROM ClubPost p GROUP BY p.clubId")
    List<Object[]> countPostsGroupedByClub();
}
