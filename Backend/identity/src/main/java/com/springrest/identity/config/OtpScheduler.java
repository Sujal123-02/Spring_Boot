package com.springrest.identity.config;

import com.springrest.identity.repository.OtpDao;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
public class OtpScheduler {
    private static final Logger logger = LoggerFactory.getLogger(OtpScheduler.class);
    private final OtpDao otpDao;

    public OtpScheduler(OtpDao otpDao) {
        this.otpDao = otpDao;
    }


    @Scheduled(fixedRate = 300_000) // every 5 minutes
    @Transactional
    public void deleteExpiredOtp() {
        int deleted = otpDao.deleteExpiredOrConsumed(Instant.now());
        if (deleted > 0) {
            logger.debug("Deleted " + deleted + " expired or consumed OTP records");
        }
    }
}
