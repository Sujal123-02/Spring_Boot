package org.example.notificationservice.repository;

import org.example.notificationservice.Entities.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface NotificationDao extends JpaRepository<Notification, UUID> {
}
