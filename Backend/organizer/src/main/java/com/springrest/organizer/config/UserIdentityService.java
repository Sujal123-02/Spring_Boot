package com.springrest.organizer.config;

import com.springrest.organizer.dto.UserDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.UUID;

@FeignClient("identity-service")
public interface UserIdentityService {
    @GetMapping("/user/{userId}")
    public UserDto findById(@PathVariable UUID userId);

    @GetMapping("/user")
    public List<UserDto> findAll();
}

