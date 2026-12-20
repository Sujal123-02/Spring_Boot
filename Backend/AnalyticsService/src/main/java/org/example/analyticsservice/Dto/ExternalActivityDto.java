package org.example.analyticsservice.Dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ExternalActivityDto {
    private UUID experienceId;
    private String title;
    private String status;
    private String categoryName;
    private String city;
    private UUID organizerId;
}
