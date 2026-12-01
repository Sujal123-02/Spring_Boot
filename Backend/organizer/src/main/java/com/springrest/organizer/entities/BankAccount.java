package com.springrest.organizer.entities;

import com.springrest.organizer.enums.VerificationStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table
@Getter
@Setter
@RequiredArgsConstructor
public class BankAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID bankAccountId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_bank_account_organizer")
    )
    private Organizer organizer;

    @Column(nullable = false)
    private String accountHolderName;

    @Column(length = 18, nullable = false)
    private Long accountNumber;

    @Column(nullable = false, length = 11)
    private String ifsc;

    private String upiId;

    @Column(nullable = false)
    private boolean primary = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VerificationStatus verificationStatus =
            VerificationStatus.PENDING;

    @CreationTimestamp
    private Instant createdAt;
}