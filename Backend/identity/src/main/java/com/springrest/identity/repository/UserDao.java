package com.springrest.identity.repository;

import com.springrest.identity.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface UserDao extends JpaRepository<User, UUID> {
    User findUserByMobileNumber(String mobileNumber);
    boolean existsByMobileNumber(String mobileNumber);
    boolean existsByEmail(String email);
    boolean existsById(UUID userId);
    User  findByMobileNumber(String mobileNumber);
    User findByEmail(String email);
}
