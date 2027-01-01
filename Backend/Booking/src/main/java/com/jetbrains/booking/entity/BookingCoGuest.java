package com.jetbrains.booking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Embeddable
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingCoGuest {


    @Column(name = "participant_id")
    private UUID participantId;

    @Column(name = "checked_in_at")
    private Instant checkedInAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "refund_due", precision = 12, scale = 2)
    private BigDecimal refundDue;

    @NotBlank(message = "Co-traveller full name is required")
    @Size(max = 100, message = "Co-traveller name cannot exceed 100 characters")
    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Min(value = 1, message = "Co-traveller age must be between 1 and 120")
    @Max(value = 120, message = "Co-traveller age must be between 1 and 120")
    @Column(name = "age")
    private Integer age;

    @Size(max = 20, message = "Mobile number cannot exceed 20 characters")
    @Column(name = "mobile_number", length = 20)
    private String mobileNumber;

    @Size(max = 30, message = "Relationship type cannot exceed 30 characters")
    @Column(name = "relationship_type", length = 30)
    private String relationshipType;
}
