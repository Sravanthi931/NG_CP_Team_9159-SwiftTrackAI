package com.swifttrack.controller;

import com.swifttrack.dto.AdminShipmentUpdateRequest;
import com.swifttrack.dto.NotificationView;
import com.swifttrack.dto.ParcelBookingRequest;
import com.swifttrack.dto.ShipmentSnapshot;
import com.swifttrack.dto.TrackingEventView;
import com.swifttrack.entity.Parcel;
import com.swifttrack.entity.TrackingHistory;
import com.swifttrack.entity.User;
import com.swifttrack.service.SwiftTrackService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ShipmentApiController {
    private final SwiftTrackService service;

    public ShipmentApiController(SwiftTrackService service) {
        this.service = service;
    }

    @GetMapping("/shipments")
    public List<ShipmentSnapshot> shipments(Authentication authentication) {
        User user = service.user(authentication.getName());
        return service.shipmentsFor(user).stream()
                .map(parcel -> ShipmentSnapshot.from(parcel, service.risk(parcel))).toList();
    }

    @PostMapping("/shipments")
    @ResponseStatus(HttpStatus.CREATED)
    public ShipmentSnapshot book(@Valid @RequestBody ParcelBookingRequest request, Authentication authentication) {
        Parcel parcel = service.book(request.toParcel(), service.user(authentication.getName()));
        return ShipmentSnapshot.from(parcel, service.risk(parcel));
    }

    @GetMapping("/shipments/{id}")
    public ShipmentSnapshot shipment(@PathVariable Long id, Authentication authentication) {
        Parcel parcel = service.ownedShipment(id, service.user(authentication.getName()));
        return ShipmentSnapshot.from(parcel, service.risk(parcel));
    }

    @GetMapping("/shipments/{id}/events")
    public List<TrackingEventView> events(@PathVariable Long id, Authentication authentication) {
        return service.eventsForViewer(id, service.user(authentication.getName())).stream()
                .map(TrackingEventView::from).toList();
    }

    @GetMapping("/public/shipments/{trackingNumber}")
    public ShipmentSnapshot publicShipment(@PathVariable String trackingNumber) {
        Parcel parcel = requireShipment(trackingNumber);
        return ShipmentSnapshot.from(parcel, service.risk(parcel));
    }

    @GetMapping("/public/shipments/{trackingNumber}/events")
    public List<TrackingEventView> publicEvents(@PathVariable String trackingNumber) {
        return service.events(requireShipment(trackingNumber)).stream().map(TrackingEventView::from).toList();
    }

    @PutMapping("/admin/shipments/{id}")
    public ShipmentSnapshot updateShipment(@PathVariable Long id,
                                           @Valid @RequestBody AdminShipmentUpdateRequest request,
                                           Authentication authentication) {
        Parcel parcel = service.updateShipment(id, request, service.user(authentication.getName()));
        return ShipmentSnapshot.from(parcel, service.risk(parcel));
    }

    @GetMapping("/admin/shipments/{id}/checkpoints")
    public List<String> routeCheckpoints(@PathVariable Long id, Authentication authentication) {
        return service.adminRouteCheckpoints(id, service.user(authentication.getName()));
    }

    @GetMapping("/notifications")
    public List<NotificationView> notifications(Authentication authentication) {
        return service.notifications(service.user(authentication.getName())).stream()
                .map(NotificationView::from).toList();
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unreadCount(Authentication authentication) {
        return Map.of("count", service.unread(service.user(authentication.getName())));
    }

    @PostMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markNotificationRead(@PathVariable Long id, Authentication authentication) {
        service.markNotificationRead(id, service.user(authentication.getName()));
    }

    private Parcel requireShipment(String trackingNumber) {
        Parcel parcel = service.track(trackingNumber);
        if (parcel == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found.");
        }
        return parcel;
    }
}
