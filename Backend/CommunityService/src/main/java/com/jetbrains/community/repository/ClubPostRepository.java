package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubPost;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ClubPostRepository extends JpaRepository<ClubPost, UUID> {
    List<ClubPost> findByClubIdOrderByIsPinnedDescCreatedAtDesc(UUID clubId);
    long countByClubId(UUID clubId);
}
