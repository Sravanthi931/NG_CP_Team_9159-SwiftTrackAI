package com.swifttrack.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
public class TrackingHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Parcel parcel;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private Parcel.Status status;

    private String location;

    @Column(length = 1000)
    private String description;

    @Column(length = 1000)
    private String delayReason;

    @ManyToOne
    private User updatedBy;

    private LocalDateTime timestamp = LocalDateTime.now();

    public TrackingHistory() {
    }

    public TrackingHistory(Parcel parcel, Parcel.Status status, String location, String description) {
        this(parcel, status, location, description, null, null);
    }

    public TrackingHistory(Parcel parcel, Parcel.Status status, String location, String description,
                           String delayReason, User updatedBy) {
        this.parcel = parcel;
        this.status = status;
        this.location = location;
        this.description = description;
        this.delayReason = delayReason;
        this.updatedBy = updatedBy;
    }

    public Long getId() { return id; }
    public Parcel getParcel() { return parcel; }
    public Parcel.Status getStatus() { return status; }
    public String getLocation() { return location; }
    public String getDescription() { return description; }
    public String getDelayReason() { return delayReason; }
    public User getUpdatedBy() { return updatedBy; }
    public LocalDateTime getTimestamp() { return timestamp; }
}
