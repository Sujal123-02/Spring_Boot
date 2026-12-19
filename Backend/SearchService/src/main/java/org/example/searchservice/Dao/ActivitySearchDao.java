package org.example.searchservice.Dao;

import org.example.searchservice.entity.ActivitySearch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ActivitySearchDao extends JpaRepository<ActivitySearch , UUID> {
    List<ActivitySearch> findByTitleContainingIgnoreCase(String title);

    List<ActivitySearch> findByCategoryNameIgnoreCase(String categoryName);

    List<ActivitySearch> findByCityIgnoreCase(String city);

    List<ActivitySearch> findByPriceBetween(
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice
    );

    List<ActivitySearch> findByActivityStatus(
            org.example.searchservice.enums.ActivityStatus activityStatus
    );
}
