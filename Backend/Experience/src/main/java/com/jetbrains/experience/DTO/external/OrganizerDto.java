package com.jetbrains.experience.DTO.external;

import lombok.Data;
import java.util.UUID;

@Data
public class OrganizerDto {
    private UUID organizerId;
    private UUID userId;
    private String organizerName;
    private String verificationStatus;
    private String organizerStatus;
}