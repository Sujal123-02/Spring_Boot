package com.springrest.identity.repository;

import com.springrest.identity.entity.OtpVerification;
import com.springrest.identity.enums.OtpChannel;
import com.springrest.identity.enums.OtpPurpose;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.UUID;

@Repository
public interface OtpDao extends JpaRepository<OtpVerification, UUID> {
    OtpVerification findTopByTargetAndChannelAndPurposeAndConsumedFalseOrderByCreatedAtDesc(String target, OtpChannel channel, OtpPurpose purpose);

    @Modifying
    @Query("""
           UPDATE OtpVerification o
           SET o.consumed = true
           WHERE o.target = :target
             AND o.channel = :channel
             AND o.purpose = :purpose
             AND o.consumed = false
           """)
    void invalidateActiveOtps(
            @Param("target") String target,
            @Param("channel") OtpChannel channel,
            @Param("purpose") OtpPurpose purpose
    );

    @Modifying
    @Query("DELETE FROM OtpVerification o WHERE o.expiresAt < :now OR o.consumed = true")
    int deleteExpiredOrConsumed(@Param("now") Instant now);
}
