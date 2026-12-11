package com.swifttrack.dto;

import com.swifttrack.entity.Notification;

import java.time.LocalDateTime;

public record NotificationView(Long id, String message, boolean read, LocalDateTime createdAt) {
    public static NotificationView from(Notification notification) {
        return new NotificationView(
                notification.getId(),
                notification.getMessage(),
                notification.isReadFlag(),
                notification.getCreatedAt()
        );
    }
}
