package org.example.analyticsservice.Dao;

import org.example.analyticsservice.Entities.CategoryAnalytics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CategoryAnalyticsDao extends JpaRepository<CategoryAnalytics, UUID> {
    Optional<CategoryAnalytics> findByCategoryId(UUID categoryId);
}
