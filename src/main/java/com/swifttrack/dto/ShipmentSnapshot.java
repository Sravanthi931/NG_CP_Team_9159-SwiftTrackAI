package com.swifttrack.dto;

import com.swifttrack.entity.Parcel;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record ShipmentSnapshot(
        Long id,
        String trackingNumber,
        Parcel.Status status,
        String currentLocation,
        LocalDate expectedDelivery,
        LocalTime estimatedDeliveryStart,
        LocalTime estimatedDeliveryEnd,
        LocalDateTime lastUpdated,
        String delayReason,
        String adminRemarks,
        String senderName,
        String receiverName,
        String deliveryRisk,
        String originCity,
        String destinationCity,
        List<String> routeCheckpoints,
        int currentCheckpointIndex
) {
    public static ShipmentSnapshot from(Parcel parcel, String deliveryRisk) {
        return new ShipmentSnapshot(
                parcel.getId(),
                parcel.getTrackingNumber(),
                parcel.getStatus(),
                parcel.getCurrentLocation(),
                parcel.getExpectedDelivery(),
                parcel.getEstimatedDeliveryStart(),
                parcel.getEstimatedDeliveryEnd(),
                parcel.getLastUpdated(),
                parcel.getDelayReason(),
                parcel.getAdminRemarks(),
                parcel.getSenderName(),
                parcel.getReceiverName(),
                deliveryRisk,
                parcel.getSenderCity(),
                parcel.getReceiverCity(),
                parcel.getRouteCheckpoints(),
                parcel.getCurrentCheckpointIndex()
        );
    }
}
