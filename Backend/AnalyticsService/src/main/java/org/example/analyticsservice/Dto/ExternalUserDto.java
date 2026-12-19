package org.example.analyticsservice.Dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ExternalUserDto {
    private UUID userId;
    private String status;
    private Instant createdAt;
}
