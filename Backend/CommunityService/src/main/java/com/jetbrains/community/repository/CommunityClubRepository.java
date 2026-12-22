package com.jetbrains.community.repository;

import com.jetbrains.community.entity.CommunityClub;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CommunityClubRepository extends JpaRepository<CommunityClub, UUID> {
    Optional<CommunityClub> findBySlugIgnoreCase(String slug);
    Optional<CommunityClub> findByExperienceRefIgnoreCase(String experienceRef);
    List<CommunityClub> findByCityIgnoreCase(String city);
}
