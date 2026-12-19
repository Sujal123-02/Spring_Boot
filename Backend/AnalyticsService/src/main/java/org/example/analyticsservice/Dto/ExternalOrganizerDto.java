package org.example.analyticsservice.Dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ExternalOrganizerDto {
    private UUID organizerId;
    private String organizerName;
    private String verificationStatus;
    private String organizerStatus;
}
