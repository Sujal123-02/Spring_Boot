package com.jetbrains.community.repository;

import com.jetbrains.community.entity.ClubPostLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClubPostLikeRepository extends JpaRepository<ClubPostLike, UUID> {
    Optional<ClubPostLike> findByPostIdAndUserId(UUID postId, UUID userId);
    List<ClubPostLike> findByUserIdAndPostIdIn(UUID userId, Collection<UUID> postIds);
}
