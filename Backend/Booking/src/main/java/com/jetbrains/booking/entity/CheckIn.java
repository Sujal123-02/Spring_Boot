package com.jetbrains.booking.entity;

import com.jetbrains.booking.enums.AttendanceStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "check_ins")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CheckIn {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "check_in_id")
    private UUID checkInId;

    @NotNull(message = "Booking reference is mandatory")
    @OneToOne
    @JoinColumn(name = "booking_id")
    private Booking booking;

    @Column(name = "check_in_time")
    private Instant checkInTime;

    @NotNull(message = "Attendance status is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "attendance_status")
    private AttendanceStatus attendanceStatus = AttendanceStatus.ABSENT;
}
