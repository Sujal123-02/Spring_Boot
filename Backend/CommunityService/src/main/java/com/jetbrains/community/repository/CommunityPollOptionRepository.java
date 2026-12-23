package com.jetbrains.community.repository;

import com.jetbrains.community.entity.CommunityPollOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface CommunityPollOptionRepository extends JpaRepository<CommunityPollOption, UUID> {
    List<CommunityPollOption> findByPollId(UUID pollId);
    List<CommunityPollOption> findByPollIdIn(Collection<UUID> pollIds);
}
