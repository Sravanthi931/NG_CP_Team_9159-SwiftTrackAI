package com.swifttrack.dto;

import com.swifttrack.entity.TrackingHistory;

import java.time.LocalDateTime;

public record TrackingEventView(
        Long id,
        String status,
        String location,
        String description,
        String delayReason,
        LocalDateTime timestamp
) {
    public static TrackingEventView from(TrackingHistory event) {
        return new TrackingEventView(
                event.getId(),
                event.getStatus().name(),
                event.getLocation(),
                event.getDescription(),
                event.getDelayReason(),
                event.getTimestamp()
        );
    }
}
