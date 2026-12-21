package com.jetbrains.booking.client;

import com.jetbrains.booking.DTO.external.MembershipCheckDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.UUID;

@FeignClient(name = "community-service", url = "${services.community.url:http://localhost:9010}")
public interface CommunityAccessClient {

    @GetMapping("/api/community/clubs/membership-check")
    MembershipCheckDto checkMembership(
            @RequestParam("experienceRef") String experienceRef,
            @RequestParam("userId") UUID userId
    );
}
