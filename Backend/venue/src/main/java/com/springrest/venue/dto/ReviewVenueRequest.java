package com.springrest.venue.dto;

import com.springrest.venue.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Setter
@Getter
@NoArgsConstructor
public class ReviewVenueRequest {
    private VerificationStatus verificationStatus;
    private String rejectedReason;
}
