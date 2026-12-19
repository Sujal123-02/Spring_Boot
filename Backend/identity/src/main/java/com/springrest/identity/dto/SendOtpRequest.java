package com.springrest.identity.dto;

import com.springrest.identity.enums.OtpChannel;
import com.springrest.identity.enums.OtpPurpose;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SendOtpRequest {
    @NotNull(message = "Channel is required")
    private OtpChannel channel;

    @NotBlank(message = "Target is required")
    private String target;

    @NotNull(message = "Purpose is required")
    private OtpPurpose purpose;
}
