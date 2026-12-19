package org.example.analyticsservice.Dao;

import org.example.analyticsservice.Entities.PlatformAnalytics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlatformAnalyticsDao extends JpaRepository<PlatformAnalytics, UUID> {
    Optional<PlatformAnalytics> findTopByOrderByLastUpdatedDesc();
}
