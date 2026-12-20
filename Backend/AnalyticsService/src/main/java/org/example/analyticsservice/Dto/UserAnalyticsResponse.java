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
public class UserAnalyticsResponse {
    private long totalUsers;
    private long activeUsers;
    private long usersInPeriod;
    private Map<String, Long> registrationTrends;
}
