package com.jetbrains.experience.Repository;

import com.jetbrains.experience.entity.Experience;
import com.jetbrains.experience.enums.ApprovalStatus;
import com.jetbrains.experience.enums.ExperienceStatus;
import com.jetbrains.experience.enums.Visibility;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ExperienceRepo extends JpaRepository<Experience, UUID> {
    List<Experience> findByStatusAndApprovalStatusAndVisibilityNot(
            ExperienceStatus status,
            ApprovalStatus approvalStatus,
            Visibility visibility);

    List<Experience> findByOrganizerId(UUID organizerId);
}
