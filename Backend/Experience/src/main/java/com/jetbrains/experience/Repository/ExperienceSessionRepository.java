package com.jetbrains.experience.Repository;

import com.jetbrains.experience.entity.ExperienceSession;
import com.jetbrains.experience.enums.SessionStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ExperienceSessionRepository extends JpaRepository<ExperienceSession, UUID> {
    List<ExperienceSession> findByExperienceId(UUID experienceId);

    List<ExperienceSession> findByStatusIn(List<SessionStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ExperienceSession s where s.sessionId = :sessionId")
    Optional<ExperienceSession> findByIdForUpdate(@Param("sessionId") UUID sessionId);
}
