package com.jetbrains.community.repository;

import com.jetbrains.community.entity.CommunityPoll;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CommunityPollRepository extends JpaRepository<CommunityPoll, UUID> {
    List<CommunityPoll> findByIsActiveTrueOrderByCreatedAtDesc();
    List<CommunityPoll> findByCityIgnoreCaseAndIsActiveTrueOrderByCreatedAtDesc(String city);
    List<CommunityPoll> findByClubIdIsNullAndIsActiveTrueOrderByCreatedAtDesc();
    List<CommunityPoll> findByClubIdIsNullAndCityIgnoreCaseAndIsActiveTrueOrderByCreatedAtDesc(String city);
    List<CommunityPoll> findByClubIdAndIsActiveTrueOrderByCreatedAtDesc(UUID clubId);
}
