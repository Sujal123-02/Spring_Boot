package com.jetbrains.community.repository;

import com.jetbrains.community.entity.CommunityPollVote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CommunityPollVoteRepository extends JpaRepository<CommunityPollVote, UUID> {
    Optional<CommunityPollVote> findByPollIdAndUserId(UUID pollId, UUID userId);
}
