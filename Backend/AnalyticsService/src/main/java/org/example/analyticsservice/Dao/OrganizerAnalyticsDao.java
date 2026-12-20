package org.example.analyticsservice.Dao;

import org.example.analyticsservice.Entities.OrganizerAnalytics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizerAnalyticsDao extends JpaRepository<OrganizerAnalytics, UUID> {
    Optional<OrganizerAnalytics> findByOrganizerId(UUID organizerId);
}
