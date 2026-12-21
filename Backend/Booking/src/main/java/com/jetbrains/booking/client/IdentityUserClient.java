package com.jetbrains.booking.client;

import com.jetbrains.booking.DTO.external.UserDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import java.util.UUID;

@FeignClient(name = "identity-service", url = "${services.identity.url:http://localhost:9001}")
public interface IdentityUserClient {

    @GetMapping("/user/{userId}")
    UserDto getUserById(@PathVariable("userId") UUID userId);
}