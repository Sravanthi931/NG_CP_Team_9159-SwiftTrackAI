package com.swifttrack.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.Stream;

@Entity
@Table(name = "parcels", indexes = @Index(name = "idx_tracking", columnList = "trackingNumber", unique = true))
public class Parcel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String trackingNumber;

    @ManyToOne(optional = false)
    private User customer;

    @ManyToOne
    private User receiver;

    @ManyToOne
    private User agent;

    @NotBlank
    private String senderName;

    @NotBlank
    private String senderPhone;

    @NotBlank
    private String senderAddress;

    private String senderCity;
    private String senderPostalCode;

    @NotBlank
    private String receiverName;

    @NotBlank
    private String receiverPhone;

    @Email
    private String receiverEmail;

    @NotBlank
    private String receiverAddress;

    private String receiverCity;
    private String receiverPostalCode;

    @NotBlank
    private String description;

    @Positive
    private double weight;

    private double length;
    private double width;
    private double height;
    private String category;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @NotNull
    private DeliveryType deliveryType = DeliveryType.STANDARD;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @NotNull
    private PaymentType paymentType = PaymentType.PREPAID;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private Status status = Status.BOOKED;

    private BigDecimal price;
    private String currentLocation = "Booking center";
    private String routeCheckpoint1;
    private String routeCheckpoint2;
    private String routeCheckpoint3;
    private String routeCheckpoint4;
    private String routeCheckpoint5;
    private String routeCheckpoint6;
    private LocalDateTime bookedAt = LocalDateTime.now();
    private LocalDateTime lastUpdated = LocalDateTime.now();
    private LocalDate expectedDelivery;
    private LocalTime estimatedDeliveryStart;
    private LocalTime estimatedDeliveryEnd;
    @Column(length = 1000)
    private String delayReason;
    @Column(length = 1000)
    private String adminRemarks;

    public enum DeliveryType {
        STANDARD, EXPRESS, SAME_DAY
    }

    public enum PaymentType {
        PREPAID, CASH_ON_DELIVERY
    }

    public enum Status {
        BOOKED,
        BOOKING_CONFIRMED,
        PICKUP_SCHEDULED,
        PICKED_UP,
        AT_ORIGIN_HUB,
        ARRIVED_AT_SORTING_FACILITY,
        IN_TRANSIT,
        REACHED_DESTINATION_CITY,
        AT_DESTINATION_HUB,
        OUT_FOR_DELIVERY,
        DELIVERY_ATTEMPTED,
        DELIVERED,
        DELAYED,
        RETURNED_TO_SENDER,
        CANCELLED
    }

    public Parcel() {
    }

    @PreUpdate
    void updateTimestamp() {
        lastUpdated = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getTrackingNumber() { return trackingNumber; }
    public void setTrackingNumber(String value) { trackingNumber = value; }
    public User getCustomer() { return customer; }
    public void setCustomer(User value) { customer = value; }
    public User getReceiver() { return receiver; }
    public void setReceiver(User value) { receiver = value; }
    public User getAgent() { return agent; }
    public void setAgent(User value) { agent = value; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String value) { senderName = value; }
    public String getSenderPhone() { return senderPhone; }
    public void setSenderPhone(String value) { senderPhone = value; }
    public String getSenderAddress() { return senderAddress; }
    public void setSenderAddress(String value) { senderAddress = value; }
    public String getSenderCity() { return senderCity; }
    public void setSenderCity(String value) { senderCity = value; }
    public String getSenderPostalCode() { return senderPostalCode; }
    public void setSenderPostalCode(String value) { senderPostalCode = value; }
    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String value) { receiverName = value; }
    public String getReceiverPhone() { return receiverPhone; }
    public void setReceiverPhone(String value) { receiverPhone = value; }
    public String getReceiverEmail() { return receiverEmail; }
    public void setReceiverEmail(String value) { receiverEmail = value; }
    public String getReceiverAddress() { return receiverAddress; }
    public void setReceiverAddress(String value) { receiverAddress = value; }
    public String getReceiverCity() { return receiverCity; }
    public void setReceiverCity(String value) { receiverCity = value; }
    public String getReceiverPostalCode() { return receiverPostalCode; }
    public void setReceiverPostalCode(String value) { receiverPostalCode = value; }
    public String getDescription() { return description; }
    public void setDescription(String value) { description = value; }
    public double getWeight() { return weight; }
    public void setWeight(double value) { weight = value; }
    public double getLength() { return length; }
    public void setLength(double value) { length = value; }
    public double getWidth() { return width; }
    public void setWidth(double value) { width = value; }
    public double getHeight() { return height; }
    public void setHeight(double value) { height = value; }
    public String getCategory() { return category; }
    public void setCategory(String value) { category = value; }
    public DeliveryType getDeliveryType() { return deliveryType; }
    public void setDeliveryType(DeliveryType value) { deliveryType = value; }
    public PaymentType getPaymentType() { return paymentType; }
    public void setPaymentType(PaymentType value) { paymentType = value; }
    public Status getStatus() { return status; }
    public void setStatus(Status value) { status = value; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal value) { price = value; }
    public String getCurrentLocation() { return currentLocation; }
    public void setCurrentLocation(String value) { currentLocation = value; }
    public List<String> getRouteCheckpoints() {
        return Stream.of(routeCheckpoint1, routeCheckpoint2, routeCheckpoint3,
                        routeCheckpoint4, routeCheckpoint5, routeCheckpoint6)
                .filter(value -> value != null && !value.isBlank())
                .toList();
    }
    public boolean hasRouteCheckpoints() { return getRouteCheckpoints().size() == 6; }
    public int getCurrentCheckpointIndex() {
        List<String> checkpoints = getRouteCheckpoints();
        for (int index = 0; index < checkpoints.size(); index++) {
            if (checkpoints.get(index).equalsIgnoreCase(currentLocation == null ? "" : currentLocation.trim())) {
                return index;
            }
        }
        return -1;
    }
    public void setRouteCheckpoints(List<String> values) {
        if (values == null || values.size() != 6 || values.stream().anyMatch(value -> value == null || value.isBlank())) {
            throw new IllegalArgumentException("Exactly six non-empty route checkpoints are required.");
        }
        routeCheckpoint1 = values.get(0).trim();
        routeCheckpoint2 = values.get(1).trim();
        routeCheckpoint3 = values.get(2).trim();
        routeCheckpoint4 = values.get(3).trim();
        routeCheckpoint5 = values.get(4).trim();
        routeCheckpoint6 = values.get(5).trim();
    }
    public LocalDateTime getBookedAt() { return bookedAt; }
    public LocalDateTime getLastUpdated() { return lastUpdated == null ? bookedAt : lastUpdated; }
    public void setLastUpdated(LocalDateTime value) { lastUpdated = value; }
    public LocalDate getExpectedDelivery() { return expectedDelivery; }
    public void setExpectedDelivery(LocalDate value) { expectedDelivery = value; }
    public LocalTime getEstimatedDeliveryStart() { return estimatedDeliveryStart; }
    public void setEstimatedDeliveryStart(LocalTime value) { estimatedDeliveryStart = value; }
    public LocalTime getEstimatedDeliveryEnd() { return estimatedDeliveryEnd; }
    public void setEstimatedDeliveryEnd(LocalTime value) { estimatedDeliveryEnd = value; }
    public String getDelayReason() { return delayReason; }
    public void setDelayReason(String value) { delayReason = value; }
    public String getAdminRemarks() { return adminRemarks; }
    public void setAdminRemarks(String value) { adminRemarks = value; }
}
