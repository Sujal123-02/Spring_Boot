package com.springrest.identity.service;


import com.springrest.identity.entity.User;

import java.util.List;
import java.util.UUID;

public interface UserService {
    User findById(UUID id);
    User findByMobileNumber(Long mobileNumber);
    List<User> findAll();
    User save(User user);
    User updateUser(User user);
    void deleteById(UUID id);
}
