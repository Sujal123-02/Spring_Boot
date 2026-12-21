package com.jetbrains.experience.Repository;

import com.jetbrains.experience.entity.ExperienceSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ExperienceSessionRepository extends JpaRepository<ExperienceSession, UUID> {
    List<ExperienceSession> findByExperienceId(UUID experienceId);
}
