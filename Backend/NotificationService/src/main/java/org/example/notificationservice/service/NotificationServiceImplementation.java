package org.example.notificationservice.service;

import org.example.notificationservice.Entities.Notification;
import org.example.notificationservice.Entities.NotificationStatus;
import org.example.notificationservice.ExceptionHandler.NotificationDeliveryException;
import org.example.notificationservice.dto.OtpResponse;
import org.example.notificationservice.dto.SendOtpRequest;
import org.example.notificationservice.repository.NotificationDao;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.MimeMessageHelper;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import java.time.LocalDateTime;

@Service
public class NotificationServiceImplementation implements NotificationService{

    private static final Logger logger = LoggerFactory.getLogger(NotificationServiceImplementation.class);
    private final NotificationDao notificationDao;
    private final ObjectProvider<JavaMailSender>  mailSenderProvider;

    @Value("${notification.email.dev-mode:true}")
    private boolean emailDevMode;

    @Value("${notification.sms.dev-mode:true}")
    private boolean smsDevMode;

    @Value("${spring.mail.username:noreply@weekend.club}")
    private String fromEmail;

    @Value("${twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${twilio.from-number:}")
    private String twilioFromNumber;

    public NotificationServiceImplementation(NotificationDao notificationDao, ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.notificationDao = notificationDao;
        this.mailSenderProvider = mailSenderProvider;
    }
    @Override
    public OtpResponse sendOtp(SendOtpRequest sendOtpRequest) {
        Notification notification = new Notification();
        notification.setRecipient(sendOtpRequest.getRecipient());
        notification.setNotificationType(sendOtpRequest.getNotificationType());
        notification.setChannel(sendOtpRequest.getChannel());
        notification.setSubject(sendOtpRequest.getSubject());
        notification.setMessage(sendOtpRequest.getMessage());

        notification = notificationDao.saveAndFlush(notification);

        try {
            switch(sendOtpRequest.getChannel()) {
                case EMAIL:
                    sendEmailOtp(notification);
                    break;
                case SMS:
                    sendSMSOtp(notification);
            }
            notification.setStatus(NotificationStatus.SENT);
            notification.setSentAt(LocalDateTime.now());
            notification = notificationDao.saveAndFlush(notification);
            OtpResponse otpResponse = new OtpResponse();
            otpResponse.setNotificationId(notification.getNotificationId());
            otpResponse.setRecipient(notification.getRecipient());
            otpResponse.setNotificationType(notification.getNotificationType());
            otpResponse.setChannel(notification.getChannel());
            otpResponse.setSubject(notification.getSubject());
            otpResponse.setStatus(notification.getStatus());
            otpResponse.setCreatedAt(notification.getCreatedAt());
            otpResponse.setSentAt(notification.getSentAt());
            return otpResponse;
        } catch (Exception e) {
            logger.error("Failed to send {} notification to {}", sendOtpRequest.getChannel(), notification.getRecipient(), e);
            notification.setStatus(NotificationStatus.FAILED);
            notificationDao.saveAndFlush(notification);
            throw new NotificationDeliveryException("Failed to deliver notification via " + sendOtpRequest.getChannel());
        }
    }

    private void sendSMSOtp(Notification notification) {
        if (smsDevMode) {
            logger.info("[DEV SMS] To={} | Message={}",
                    notification.getRecipient(), notification.getMessage());
            return;
        }

        if (twilioAccountSid.isBlank() || twilioAuthToken.isBlank() || twilioFromNumber.isBlank()) {
            throw new IllegalStateException("Twilio credentials are not configured");
        }

        // Twilio requires E.164 format without spaces (e.g. +919689235125)
        String toNumber = notification.getRecipient().replaceAll("\\s+", "");

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("To", toNumber);
        formData.add("From", twilioFromNumber);
        formData.add("Body", notification.getMessage());

        RestClient.create()
                .post()
                .uri("https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json", twilioAccountSid)
                .headers(headers -> headers.setBasicAuth(twilioAccountSid, twilioAuthToken))
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(formData)
                .retrieve()
                .toBodilessEntity();

        logger.info("[TWILIO SMS] Sent to={}", toNumber);
    }

    private void sendEmailOtp(Notification notification) {
        if (emailDevMode) {
            logger.info("[DEV EMAIL] To={} | Subject={} | Body={}",
                    notification.getRecipient(), notification.getSubject(), notification.getMessage());
            return;
        }
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new IllegalStateException("JavaMailSender is not configured");
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setFrom(fromEmail, "Weekend");
            helper.setTo(notification.getRecipient());
            helper.setSubject(notification.getSubject());

            String html = buildOtpEmailHtml(notification.getMessage());
            // Plain text fallback + HTML (helps deliverability / spam score)
            helper.setText(notification.getMessage(), html);

            mailSender.send(mimeMessage);
            logger.info("[SMTP EMAIL] Sent HTML email to={}", notification.getRecipient());
        } catch (Exception e) {
            throw new RuntimeException("Failed to build or send HTML email", e);
        }
    }

    private String buildOtpEmailHtml(String plainMessage) {
        // Extract the 6-digit OTP from the message so you don't have to change the Feign DTO
        Matcher matcher = Pattern.compile("\\b(\\d{6})\\b").matcher(plainMessage);
        String otp = matcher.find() ? matcher.group(1) : plainMessage;

        return """
        <!DOCTYPE html>
        <html>
        <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
          <table width="100%%" cellpadding="0" cellspacing="0" style="background-color:#FAF9F6;padding:32px 16px;">
            <tr>
              <td align="center">
                <table width="100%%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E8E3DA;">
                  <tr>
                    <td style="background-color:#1A1816;padding:24px 32px;text-align:center;">
                      <div style="font-size:22px;font-weight:800;color:#FFFFFF;letter-spacing:-0.5px;">weekend<span style="color:#00A8C6;">.</span></div>
                      <div style="font-size:16px;font-weight:600;color:#F7E7C8;margin-top:8px;">Email address verification</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px;text-align:center;color:#1A1816;">
                      <p style="margin:0 0 20px;font-size:14px;color:#5C564E;line-height:1.5;">
                        Please enter this 6-digit code to continue on Weekend:
                      </p>
                      <div style="display:inline-block;background-color:#FAF9F6;border:1px solid #E8E3DA;border-radius:12px;padding:14px 32px;font-size:32px;font-weight:800;letter-spacing:8px;color:#1A1816;">
                        %s
                      </div>
                      <p style="margin:20px 0 8px;font-size:13px;color:#5C564E;">
                        This code expires in <strong>5 minutes</strong>.
                      </p>
                      <p style="margin:0;font-size:12px;color:#8C857B;line-height:1.5;">
                        Your OTP is confidential. Do not share it with anyone. Weekend will never ask for it.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color:#F7E7C8;padding:16px 32px;text-align:center;font-size:11px;color:#5C564E;">
                      Weekend Experiences &middot; Pune &amp; Mumbai
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
        """.formatted(otp);
    }
}
