package org.example.paymentservice.Services;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.Refund;
import com.razorpay.Utils;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Service
public class RazorpayService {

    private final RazorpayClient razorpayClient;
    private final String keyId;

    // Initialize Razorpay Client
    public RazorpayService(
            @Value("${razorpay.key.id}") String keyId,
            @Value("${razorpay.key.secret}") String keySecret
    ) throws Exception {

        this.keyId = keyId;
        this.razorpayClient = new RazorpayClient(keyId, keySecret);
    }

    // Create Razorpay Order
    public Map<String, Object> createOrder(
            BigDecimal amount,
            String receipt
    ) throws Exception {

        // Convert Rupees into Paise
        int amountInPaise = amount
                .multiply(BigDecimal.valueOf(100))
                .intValueExact();

        JSONObject orderRequest = new JSONObject();

        orderRequest.put("amount", amountInPaise);
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt", receipt);

        Order order = razorpayClient.orders.create(orderRequest);

        Map<String, Object> response = new HashMap<>();

        response.put("razorpayOrderId", order.get("id"));
        response.put("amount", order.get("amount"));
        response.put("currency", order.get("currency"));
        response.put("keyId", keyId);

        return response;
    }

    // Verify Razorpay Payment Signature
    public boolean verifyPayment(
            String razorpayOrderId,
            String razorpayPaymentId,
            String razorpaySignature
    ) throws Exception {

        JSONObject attributes = new JSONObject();

        attributes.put("razorpay_order_id", razorpayOrderId);
        attributes.put("razorpay_payment_id", razorpayPaymentId);
        attributes.put("razorpay_signature", razorpaySignature);

        try {
            Utils.verifyPaymentSignature(
                    attributes,
                    getKeySecret()
            );

            return true;

        } catch (Exception e) {
            return false;
        }
    }

    // Initiate Razorpay Refund for a captured payment
    public String refundPayment(String razorpayPaymentId, BigDecimal amount) throws Exception {
        int amountInPaise = amount
                .multiply(BigDecimal.valueOf(100))
                .intValueExact();

        JSONObject refundRequest = new JSONObject();
        refundRequest.put("amount", amountInPaise);

        Refund refund = razorpayClient.payments.refund(razorpayPaymentId, refundRequest);
        return refund.get("id");
    }

    // Get Razorpay Key Secret
    @Value("${razorpay.key.secret}")
    private String keySecret;

    private String getKeySecret() {
        return keySecret;
    }

}