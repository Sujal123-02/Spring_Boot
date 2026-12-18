package com.springrest.organizer.dto;

import com.springrest.organizer.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class BankAccountResponse {
    private UUID bankAccountId;
    private UUID organizerId;
    private String accountHolderName;
    private String accountNumber;
    private String ifsc;
    private String upiId;
    private boolean isPrimary;
    private VerificationStatus verificationStatus;
    private Instant createdAt;
}
