package com.springrest.organizer.dto;

import com.springrest.organizer.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ReviewDocumentRequest {
    private VerificationStatus verificationStatus;
    private String rejectionReason;
}
