package org.example.analyticsservice.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityAnalyticsResponse {
    private long totalActivities;
    private long publishedActivities;
    private long pendingActivities;
    private Map<String, Long> activitiesByCategory;
    private Map<String, Long> activitiesByCity;
    private Map<String, Long> mostPopularActivities;
}
