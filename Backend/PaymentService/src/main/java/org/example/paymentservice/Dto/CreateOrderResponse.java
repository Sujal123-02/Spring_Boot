package org.example.paymentservice.Dto;

import lombok.Data;

@Data
public class CreateOrderResponse {
    private String razorpayOrderId;
    private String currency;
    private Integer amount;
    private String keyId;
    private String paymentId;
}
