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
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(fromEmail);
        mail.setTo(notification.getRecipient());
        mail.setSubject(notification.getSubject());
        mail.setText(notification.getMessage());
        mailSender.send(mail);
    }
}
