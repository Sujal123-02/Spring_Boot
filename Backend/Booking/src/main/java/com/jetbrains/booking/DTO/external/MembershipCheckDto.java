package com.jetbrains.booking.DTO.external;

import lombok.Data;
import java.util.UUID;

@Data
public class MembershipCheckDto {
    private Boolean isMember;
    private Boolean clubFound;
    private UUID clubId;
    private String clubName;
    private String slug;
    private String joinPolicy;
    private String status;
}
