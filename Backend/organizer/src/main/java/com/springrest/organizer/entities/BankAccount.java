package com.springrest.organizer.entities;

import com.springrest.organizer.enums.VerificationStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "bank_account")
@Getter
@Setter
@NoArgsConstructor
public class BankAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID bankAccountId;

    @ManyToOne(optional = false)
    @JoinColumn(
            name = "organizer_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_bank_account_organizer")
    )
    private Organizer organizer;

    @Column(nullable = false)
    private String accountHolderName;

    @Column(length = 20, nullable = false)
    private String accountNumber;

    @Column(nullable = false, length = 11)
    private String ifsc;

    private String upiId;

    @Column(nullable = false)
    private boolean isPrimary = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private VerificationStatus verificationStatus =
            VerificationStatus.PENDING;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;
}