package com.jetbrains.community.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class MembershipDecisionRequest {
    @NotBlank(message = "Decision status is required (APPROVED or REJECTED)")
    private String status;

    private String hostRole;
}
