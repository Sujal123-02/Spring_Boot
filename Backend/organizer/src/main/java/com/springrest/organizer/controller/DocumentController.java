package com.springrest.organizer.controller;

import com.springrest.organizer.dto.CreateDocumentRequest;
import com.springrest.organizer.dto.DocumentResponse;
import com.springrest.organizer.dto.ReUploadDocumentRequest;
import com.springrest.organizer.dto.ReviewDocumentRequest;
import com.springrest.organizer.repository.DocumentRepository;
import com.springrest.organizer.service.DocumentService;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/document")
public class DocumentController {

    private final DocumentService documentService;
    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    public List<DocumentResponse> findAll() {
        return documentService.findAll();
    }

    @GetMapping("/{documentId}")
    public DocumentResponse findById(@PathVariable UUID documentId) {
        return documentService.findById(documentId);
    }

    @GetMapping("/organizer/{organizerId}")
    public List<DocumentResponse> findByOrganizerId(@PathVariable UUID organizerId) {
        return documentService.findByOrganizerId(organizerId);
    }

    @PostMapping
    public DocumentResponse save(@RequestBody CreateDocumentRequest createDocumentRequest) {
        return documentService.save(createDocumentRequest);
    }

    @PutMapping("/{documentId}")
    public DocumentResponse reUpload(@PathVariable UUID documentId, @RequestBody ReUploadDocumentRequest reUploadDocumentRequest) {
        return  documentService.reUpload(documentId, reUploadDocumentRequest);
    }

    @PatchMapping("/{documentId}")
    public DocumentResponse reviewDocument(@PathVariable UUID documentId, @RequestBody ReviewDocumentRequest reviewDocumentRequest) {
        return documentService.reviewDocument(documentId, reviewDocumentRequest);
    }

    @DeleteMapping("/{documentId}")
    public String delete(@PathVariable UUID documentId) {
        return documentService.delete(documentId);
    }
}
