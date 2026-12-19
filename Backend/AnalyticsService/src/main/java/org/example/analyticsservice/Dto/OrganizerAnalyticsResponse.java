package org.example.analyticsservice.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrganizerAnalyticsResponse {
    private long totalOrganizers;
    private long verifiedOrganizers;
    private long pendingOrganizerVerifications;
    private Map<UUID, Long> organizerWiseActivityCount;
    private Map<UUID, Long> organizerWiseBookingCount;
}
