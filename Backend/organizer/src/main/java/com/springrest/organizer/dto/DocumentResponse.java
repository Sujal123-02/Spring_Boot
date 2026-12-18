package com.springrest.organizer.dto;

import com.springrest.organizer.enums.DocumentType;
import com.springrest.organizer.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class DocumentResponse {

    private UUID documentId;
    private UUID organizerId;
    private DocumentType documentType;
    private String storageKey;
    private VerificationStatus verificationStatus;
    private String rejectionReason;
    private Instant reviewedAt;
    private Instant uploadedAt;
}
