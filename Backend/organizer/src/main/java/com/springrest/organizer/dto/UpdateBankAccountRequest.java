package com.springrest.organizer.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UpdateBankAccountRequest {
    private String accountHolderName;
    private String accountNumber;
    private String ifsc;
    private String upiId;
}
