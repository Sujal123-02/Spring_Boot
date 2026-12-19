package org.example.analyticsservice.Dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ExternalBookingDto {
    private UUID bookingId;
    private UUID experienceId;
    private UUID organizerId;
    private String status;
    private LocalDateTime createdAt;
}
