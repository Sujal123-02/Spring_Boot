package com.springrest.organizer.service;

import com.springrest.organizer.dto.CreateDocumentRequest;
import com.springrest.organizer.dto.DocumentResponse;
import com.springrest.organizer.dto.ReUploadDocumentRequest;
import com.springrest.organizer.dto.ReviewDocumentRequest;
import com.springrest.organizer.entities.Organizer;
import com.springrest.organizer.entities.OrganizerDocument;
import com.springrest.organizer.enums.DocumentType;
import com.springrest.organizer.enums.OrganizerStatus;
import com.springrest.organizer.enums.VerificationStatus;
import com.springrest.organizer.exceptionHandling.DuplicateDocumentException;
import com.springrest.organizer.exceptionHandling.OrganizerDocumentNotFoundException;
import com.springrest.organizer.exceptionHandling.OrganizerNotFoundException;
import com.springrest.organizer.repository.DocumentRepository;
import com.springrest.organizer.repository.OrganizerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentServiceImplementation implements DocumentService {
    private final DocumentRepository documentRepository;
    private final OrganizerRepository organizerRepository;

    public DocumentServiceImplementation(DocumentRepository documentRepository, OrganizerRepository organizerRepository) {
        this.documentRepository = documentRepository;
        this.organizerRepository = organizerRepository;
    }

    private DocumentResponse DocumentToDocumentResponse (OrganizerDocument od) {
        DocumentResponse dr = new DocumentResponse();
        dr.setDocumentId(od.getDocumentId());
        dr.setOrganizerId(od.getOrganizer().getOrganizerId());
        dr.setDocumentType(od.getDocumentType());
        dr.setStorageKey(od.getStorageKey());
        dr.setVerificationStatus(od.getVerificationStatus());
        dr.setRejectionReason(od.getRejectionReason());
        dr.setReviewedAt(od.getReviewedAt());
        dr.setUploadedAt(od.getUploadedAt());
        return dr;
    }

    @Override
    public List<DocumentResponse> findAll() {
        List<OrganizerDocument> documents = documentRepository.findAll();
        List<DocumentResponse> documentResponses = new ArrayList<>();
        for (OrganizerDocument od : documents) {
            if (od.getOrganizer().getOrganizerStatus() == OrganizerStatus.ACTIVE) {
                documentResponses.add(DocumentToDocumentResponse(od));
            }
        }
        return documentResponses;
    }

    @Override
    public DocumentResponse findById(UUID documentId) {
        OrganizerDocument od = documentRepository.findById(documentId).orElseThrow(() -> new OrganizerDocumentNotFoundException("Document with id: " + documentId + " not found"));
        if (od.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with documentId: " + documentId + " no longer exists");
        }
        return DocumentToDocumentResponse(od);
    }

    @Override
    public List<DocumentResponse> findByOrganizerId(UUID organizerId) {
        List<OrganizerDocument> ods = documentRepository.findAllByOrganizer_OrganizerId(organizerId);
        Organizer o = organizerRepository.findById(organizerId).orElseThrow(() -> new OrganizerNotFoundException("Organizer with id: " + organizerId + " not found"));
        if (o.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with id: " +organizerId + " no longer exists");
        }
        List<DocumentResponse> documentResponses = new ArrayList<>();
        for (OrganizerDocument od : ods) {
            documentResponses.add(DocumentToDocumentResponse(od));
        }

        return documentResponses;
    }

    @Transactional
    @Override
    public DocumentResponse save(CreateDocumentRequest createDocumentRequest) {
        if (createDocumentRequest.getOrganizerId() == null) {
            throw new IllegalArgumentException("Organizer id must not be null");
        }
        Organizer o = organizerRepository.findById(createDocumentRequest.getOrganizerId()).orElseThrow(() -> new OrganizerNotFoundException("Organizer with id: " + createDocumentRequest.getOrganizerId() + " not found"));
        if (o.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with id: " + createDocumentRequest.getOrganizerId() + " not found");
        }
        OrganizerDocument od = new OrganizerDocument();
        od.setOrganizer(o);
        if (createDocumentRequest.getDocumentType() == null) {
            throw new IllegalArgumentException("Document type must not be null");
        } else {
            if (createDocumentRequest.getDocumentType() != DocumentType.OTHER && documentRepository.existsByOrganizer_OrganizerIdAndDocumentType(createDocumentRequest.getOrganizerId(), createDocumentRequest.getDocumentType())) {
                throw new DuplicateDocumentException("Different documents with the same documentType cannot be uploaded");
            }
            od.setDocumentType(createDocumentRequest.getDocumentType());
        }
        if (createDocumentRequest.getStorageKey() == null || createDocumentRequest.getStorageKey().isBlank()) {
            throw new IllegalArgumentException("Storage key must not be null");
        } else {
            if (documentRepository.existsByStorageKey(createDocumentRequest.getStorageKey())) {
                throw new DuplicateDocumentException("Different documents with the same storageKey cannot be uploaded");
            } else {

                od.setStorageKey(createDocumentRequest.getStorageKey().trim());
            }
        }

        return DocumentToDocumentResponse(documentRepository.saveAndFlush(od));
    }

    @Transactional
    @Override
    public DocumentResponse reUpload(UUID documentId, ReUploadDocumentRequest reUploadDocumentRequest) {
        OrganizerDocument od = documentRepository.findById(documentId).orElseThrow(() -> new OrganizerDocumentNotFoundException("Document with id: " + documentId + " not found"));
        if (od.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with documentId: " + documentId + " no longer exists");
        }
        if (od.getVerificationStatus() == VerificationStatus.VERIFIED) {
            throw new IllegalStateException("Verified document cannot be re-uploaded");
        }
        if (reUploadDocumentRequest.getStorageKey() == null || reUploadDocumentRequest.getStorageKey().isBlank()) {
            throw new IllegalArgumentException("Storage key must not be null");
        }
        if (documentRepository.existsByStorageKey(reUploadDocumentRequest.getStorageKey())) {
            throw new DuplicateDocumentException("Different documents with the same storageKey cannot be uploaded");
        }
        od.setStorageKey(reUploadDocumentRequest.getStorageKey().trim());
        od.setVerificationStatus(VerificationStatus.PENDING);
        od.setRejectionReason(null);
        od.setReviewedAt(null);

        return DocumentToDocumentResponse(documentRepository.saveAndFlush(od));

    }

    @Transactional
    @Override
    public DocumentResponse reviewDocument(UUID documentId, ReviewDocumentRequest reviewDocumentRequest) {
        OrganizerDocument od = documentRepository.findById(documentId).orElseThrow(() -> new OrganizerDocumentNotFoundException("Document with id: " + documentId + " not found"));
        if (od.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with documentId: " + documentId + " no longer exists");
        }
        if (reviewDocumentRequest.getVerificationStatus() == null) {
            throw new IllegalArgumentException("Verification status must not be null");
        } else {
            od.setVerificationStatus(reviewDocumentRequest.getVerificationStatus());
        }
        if (reviewDocumentRequest.getVerificationStatus() == VerificationStatus.REJECTED || reviewDocumentRequest.getVerificationStatus() == VerificationStatus.REQUIRES_ACTION) {
            if (reviewDocumentRequest.getRejectionReason() == null || reviewDocumentRequest.getRejectionReason().isBlank()) {
                throw new IllegalArgumentException("Rejection reason must not be empty");
            }
            od.setRejectionReason(reviewDocumentRequest.getRejectionReason());
        } else if (reviewDocumentRequest.getVerificationStatus() == VerificationStatus.PENDING) {
            throw new IllegalStateException("Verification status cannot be pending");
        } else {
            od.setRejectionReason(null);
        }
        od.setReviewedAt(Instant.now());
        return DocumentToDocumentResponse(documentRepository.saveAndFlush(od));
    }

    @Transactional
    @Override
    public String delete(UUID documentId) {
        OrganizerDocument od = documentRepository.findById(documentId).orElseThrow(() -> new OrganizerDocumentNotFoundException("Document with id: " + documentId + " not found"));
        if (od.getOrganizer().getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with documentId: " + documentId + " no longer exists");
        }
        documentRepository.delete(od);
        return "Document with id " + documentId + " has been deleted";
    }
}
