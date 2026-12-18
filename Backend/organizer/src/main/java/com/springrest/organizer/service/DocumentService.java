package com.springrest.organizer.service;

import com.springrest.organizer.dto.CreateDocumentRequest;
import com.springrest.organizer.dto.DocumentResponse;
import com.springrest.organizer.dto.ReUploadDocumentRequest;
import com.springrest.organizer.dto.ReviewDocumentRequest;

import java.util.List;
import java.util.UUID;

public interface DocumentService {
    public List<DocumentResponse> findAll();
    public DocumentResponse findById(UUID documentId);
    public List<DocumentResponse> findByOrganizerId(UUID organizerId);
    public DocumentResponse save(CreateDocumentRequest createDocumentRequest);
    public DocumentResponse reUpload(UUID documentId, ReUploadDocumentRequest reUploadDocumentRequest);
    public DocumentResponse reviewDocument(UUID documentId, ReviewDocumentRequest reviewDocumentRequest);
    public String delete(UUID documentId);
}
