package com.springrest.organizer.repository;

import com.springrest.organizer.entities.Organizer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface OrganizerRepository extends JpaRepository<Organizer, UUID> {
    public Organizer findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);
}
