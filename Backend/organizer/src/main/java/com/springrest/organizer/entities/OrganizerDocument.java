package com.springrest.organizer.entities;

import com.springrest.organizer.enums.DocumentType;
import com.springrest.organizer.enums.VerificationStatus;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.RequiredArgsConstructor;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(
        name = "organizer_document",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_document_storage_key",
                columnNames = "storage_key")
)
public class OrganizerDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID documentId;

    // Actual foreign key within Organizer Service database.
    @ManyToOne(optional = false)
    @JoinColumn(
            name = "organizer_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_document_organizer")
    )
    private Organizer organizer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private DocumentType documentType;

    // Reference to privately stored file, not a public URL.
    @Column(nullable = false, length = 500)
    private String storageKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private VerificationStatus verificationStatus =
            VerificationStatus.PENDING;

    @Column(length = 500)
    private String rejectionReason;

    private Instant reviewedAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant uploadedAt;
}