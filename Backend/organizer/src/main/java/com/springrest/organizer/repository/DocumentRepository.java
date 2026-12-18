package com.springrest.organizer.repository;

import com.springrest.organizer.entities.OrganizerDocument;
import com.springrest.organizer.enums.DocumentType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DocumentRepository extends JpaRepository<OrganizerDocument, UUID> {
    List<OrganizerDocument> findAllByOrganizer_OrganizerId(UUID organizerId);
    boolean existsByStorageKey(String storageKey);
    boolean existsByOrganizer_OrganizerIdAndDocumentType(UUID organizerId, DocumentType documentType);
}
