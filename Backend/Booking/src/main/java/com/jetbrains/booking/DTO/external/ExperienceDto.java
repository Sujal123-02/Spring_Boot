package com.jetbrains.booking.DTO.external;

import lombok.Data;
import java.util.UUID;

@Data
public class ExperienceDto {
    private UUID experienceId;
    private UUID organizerId;
    private String title;
    private String visibility;
    private String status;
}
