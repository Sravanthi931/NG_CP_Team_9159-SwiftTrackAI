package com.swifttrack.service;

import com.swifttrack.dto.AdminShipmentUpdateRequest;
import com.swifttrack.entity.*;
import com.swifttrack.repository.*;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
public class SwiftTrackService {
    private final UserRepository users;
    private final ParcelRepository parcels;
    private final TrackingRepository history;
    private final NotificationRepository notes;
    private final PasswordEncoder encoder;
    private final OpenRouteServiceClient routeClient;

    public SwiftTrackService(UserRepository users, ParcelRepository parcels, TrackingRepository history,
                             NotificationRepository notes, PasswordEncoder encoder,
                             OpenRouteServiceClient routeClient) {
        this.users = users;
        this.parcels = parcels;
        this.history = history;
        this.notes = notes;
        this.encoder = encoder;
        this.routeClient = routeClient;
    }

    @Transactional
    public User register(User user, User.Role role) {
        if (role != User.Role.SENDER && role != User.Role.RECEIVER) {
            throw new IllegalArgumentException("Only sender and receiver accounts can self-register.");
        }
        user.setRole(role);
        user.setEmail(normalizeEmail(user.getEmail()));
        if (users.findByEmailIgnoreCase(user.getEmail()).isPresent()) {
            throw new IllegalArgumentException("That email is already registered.");
        }
        user.setPassword(encoder.encode(user.getPassword()));
        User saved = users.save(user);
        if (role == User.Role.RECEIVER) {
            List<Parcel> addressedToReceiver = parcels.findByReceiverEmailIgnoreCaseOrderByBookedAtDesc(saved.getEmail());
            for (Parcel parcel : addressedToReceiver) {
                parcel.setReceiver(saved);
                parcels.save(parcel);
                notes.save(new Notification(saved,
                        "Shipment " + parcel.getTrackingNumber() + " addressed to you is now linked to your account."));
            }
        }
        return saved;
    }

    public User register(User user) {
        return register(user, User.Role.SENDER);
    }

    public User user(String email) {
        return users.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
    }

    @Transactional
    public Parcel book(Parcel parcel, User sender) {
        if (!isSender(sender.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only senders can create bookings.");
        }
        if (parcel.getReceiverEmail() == null || parcel.getReceiverEmail().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Receiver email is required.");
        }
        parcel.setCustomer(sender);
        parcel.setTrackingNumber(newTrackingNumber());
        parcel.setReceiverEmail(normalizeEmail(parcel.getReceiverEmail()));
        parcel.setAgent(null);
        parcel.setStatus(Parcel.Status.BOOKING_CONFIRMED);
        parcel.setCurrentLocation("Booking center");
        parcel.setLastUpdated(LocalDateTime.now());
        calculateEstimateAndPrice(parcel);
        users.findByEmailIgnoreCase(parcel.getReceiverEmail())
                .filter(account -> account.getRole() == User.Role.RECEIVER)
                .ifPresent(parcel::setReceiver);
        Parcel saved = parcels.save(parcel);
        recordEvent(saved, "Booking confirmed", null, sender);
        return saved;
    }

    @Transactional
    public TrackingHistory addEvent(Parcel parcel, Parcel.Status status, String location, String description) {
        return updateOperationalStatus(parcel, status, location, description, null);
    }

    @Transactional
    public TrackingHistory updateOperationalStatus(Parcel parcel, Parcel.Status status, String location,
                                                   String description, User actor) {
        parcel.setStatus(status);
        parcel.setCurrentLocation(location.trim());
        parcel.setLastUpdated(LocalDateTime.now());
        parcels.save(parcel);
        return recordEvent(parcel, description, null, actor);
    }

    @Transactional
    public Parcel updateShipment(Long id, AdminShipmentUpdateRequest request, User admin) {
        if (admin.getRole() != User.Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can update shipment details.");
        }
        Parcel parcel = parcels.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found."));
        String selectedLocation = request.getLocation() == null ? "" : request.getLocation().trim();
        if (selectedLocation.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a current location.");
        }
        if (request.getEstimatedDeliveryStart() != null || request.getEstimatedDeliveryEnd() != null) {
            if (request.getEstimatedDeliveryStart() == null || request.getEstimatedDeliveryEnd() == null
                    || !request.getEstimatedDeliveryStart().isBefore(request.getEstimatedDeliveryEnd())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid delivery time window.");
            }
        }
        if (request.getStatus() == Parcel.Status.DELAYED
                && (request.getDelayReason() == null || request.getDelayReason().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A delay reason is required when the shipment is delayed.");
        }

        String oldLocation = parcel.getCurrentLocation();
        Parcel.Status oldStatus = parcel.getStatus();
        LocalDate oldDate = parcel.getExpectedDelivery();
        LocalTime oldStart = parcel.getEstimatedDeliveryStart();
        LocalTime oldEnd = parcel.getEstimatedDeliveryEnd();
        String oldReason = parcel.getDelayReason();
        String oldRemarks = parcel.getAdminRemarks();

        parcel.setStatus(request.getStatus());
        parcel.setCurrentLocation(selectedLocation);
        if (request.getExpectedDelivery() != null) {
            parcel.setExpectedDelivery(request.getExpectedDelivery());
        }
        if (request.getEstimatedDeliveryStart() != null) {
            parcel.setEstimatedDeliveryStart(request.getEstimatedDeliveryStart());
            parcel.setEstimatedDeliveryEnd(request.getEstimatedDeliveryEnd());
        }
        parcel.setDelayReason(request.getStatus() == Parcel.Status.DELAYED
                ? trimToNull(request.getDelayReason()) : null);
        parcel.setAdminRemarks(trimToNull(request.getRemarks()));

        boolean changed = oldStatus != parcel.getStatus()
                || !Objects.equals(oldLocation, parcel.getCurrentLocation())
                || !Objects.equals(oldDate, parcel.getExpectedDelivery())
                || !Objects.equals(oldStart, parcel.getEstimatedDeliveryStart())
                || !Objects.equals(oldEnd, parcel.getEstimatedDeliveryEnd())
                || !Objects.equals(oldReason, parcel.getDelayReason())
                || !Objects.equals(oldRemarks, parcel.getAdminRemarks());

        if (changed) {
            parcel.setLastUpdated(LocalDateTime.now());
        }
        Parcel saved = parcels.save(parcel);
        if (changed) {
            recordEvent(saved, updateNotificationMessage(saved, oldDate, oldStart, oldEnd, oldStatus, oldLocation),
                    parcel.getDelayReason(), admin);
        }
        return saved;
    }

    @Transactional
    public List<String> routeCheckpoints(Parcel parcel) {
        if (parcel.hasRouteCheckpoints()) {
            return parcel.getRouteCheckpoints();
        }
        List<String> checkpoints = routeClient.checkpoints(parcel.getSenderCity(), parcel.getReceiverCity());
        parcel.setRouteCheckpoints(checkpoints);
        parcels.save(parcel);
        return parcel.getRouteCheckpoints();
    }

    @Transactional
    public List<String> adminRouteCheckpoints(Long id, User admin) {
        if (admin.getRole() != User.Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only admins can load shipment route checkpoints.");
        }
        Parcel parcel = parcels.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found."));
        return routeCheckpoints(parcel);
    }

    private String updateNotificationMessage(Parcel parcel, LocalDate oldDate, LocalTime oldStart, LocalTime oldEnd,
                                             Parcel.Status oldStatus, String oldLocation) {
        StringBuilder message = new StringBuilder("Shipment ").append(parcel.getTrackingNumber()).append(" updated:");
        if (oldStatus != parcel.getStatus()) {
            message.append(" status is now ").append(displayStatus(parcel.getStatus())).append(';');
        }
        if (!Objects.equals(oldLocation, parcel.getCurrentLocation())) {
            message.append(" location is ").append(parcel.getCurrentLocation()).append(';');
        }
        if (!Objects.equals(oldDate, parcel.getExpectedDelivery())
                || !Objects.equals(oldStart, parcel.getEstimatedDeliveryStart())
                || !Objects.equals(oldEnd, parcel.getEstimatedDeliveryEnd())) {
            message.append(" estimated delivery schedule changed;");
        }
        if (parcel.getStatus() == Parcel.Status.DELAYED && parcel.getDelayReason() != null) {
            message.append(" delay reason: ").append(parcel.getDelayReason()).append(';');
        }
        if (parcel.getAdminRemarks() != null) {
            message.append(" remarks: ").append(parcel.getAdminRemarks()).append(';');
        }
        return message.toString();
    }

    private TrackingHistory recordEvent(Parcel parcel, String description, String delayReason, User actor) {
        TrackingHistory event = history.save(new TrackingHistory(
                parcel, parcel.getStatus(), parcel.getCurrentLocation(), description, delayReason, actor));
        notifyParticipants(parcel, "Shipment " + parcel.getTrackingNumber() + ": " + description
                + " (" + displayStatus(parcel.getStatus()) + " at " + parcel.getCurrentLocation() + ").");
        return event;
    }

    private void notifyParticipants(Parcel parcel, String message) {
        if (parcel.getCustomer() != null) {
            notes.save(new Notification(parcel.getCustomer(), message));
        }
        User receiver = parcel.getReceiver();
        if (receiver != null && (parcel.getCustomer() == null
                || !Objects.equals(receiver.getId(), parcel.getCustomer().getId()))) {
            notes.save(new Notification(receiver, message));
        }
    }

    @Transactional
    public boolean markNotificationRead(Long notificationId, User user) {
        Notification notification = notes.findByIdAndUser(notificationId, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found."));
        notification.setReadFlag(true);
        notes.save(notification);
        return true;
    }

    public Parcel track(String trackingNumber) {
        return parcels.findByTrackingNumberIgnoreCase(trackingNumber).orElse(null);
    }

    public List<TrackingHistory> events(Parcel parcel) {
        return history.findByParcelOrderByTimestampAsc(parcel);
    }

    public List<Parcel> customerParcels(User user) {
        return parcels.findByCustomerOrderByBookedAtDesc(user);
    }

    public List<Parcel> receiverParcels(User user) {
        return parcels.findByReceiverEmailIgnoreCaseOrderByBookedAtDesc(user.getEmail());
    }

    public List<Parcel> agentParcels(User user) {
        return parcels.findByAgentOrderByBookedAtDesc(user);
    }

    public List<Notification> notifications(User user) {
        return notes.findTop6ByUserOrderByCreatedAtDesc(user);
    }

    public long unread(User user) {
        return notes.countByUserAndReadFlagFalse(user);
    }

    public List<Parcel> all() {
        return parcels.findAll();
    }

    public List<Parcel> searchShipments(String query) {
        if (query == null || query.isBlank()) {
            return all();
        }
        String term = query.trim().toLowerCase(Locale.ROOT);
        return all().stream().filter(parcel ->
                contains(parcel.getTrackingNumber(), term)
                        || contains(parcel.getSenderName(), term)
                        || contains(parcel.getReceiverName(), term)
                        || contains(parcel.getSenderPhone(), term)
                        || contains(parcel.getReceiverPhone(), term)
        ).toList();
    }

    public List<User> agents() {
        return users.findAll().stream().filter(user -> user.getRole() == User.Role.DELIVERY_AGENT).toList();
    }

    public long count(User.Role role) {
        return users.countByRole(role);
    }

    public long senderCount() {
        return count(User.Role.SENDER) + count(User.Role.CUSTOMER);
    }

    public long status(Parcel.Status status) {
        return parcels.countByStatus(status);
    }

    public long activeCount() {
        return all().stream().filter(parcel -> parcel.getStatus() != Parcel.Status.DELIVERED
                && parcel.getStatus() != Parcel.Status.CANCELLED
                && parcel.getStatus() != Parcel.Status.RETURNED_TO_SENDER).count();
    }

    public long deliveredCount() {
        return status(Parcel.Status.DELIVERED);
    }

    public boolean canView(Parcel parcel, User viewer) {
        if (viewer.getRole() == User.Role.ADMIN) {
            return true;
        }
        if (isSender(viewer.getRole())) {
            return parcel.getCustomer() != null && Objects.equals(parcel.getCustomer().getId(), viewer.getId());
        }
        if (viewer.getRole() == User.Role.RECEIVER) {
            return parcel.getReceiverEmail() != null && parcel.getReceiverEmail().equalsIgnoreCase(viewer.getEmail());
        }
        return viewer.getRole() == User.Role.DELIVERY_AGENT
                && parcel.getAgent() != null && Objects.equals(parcel.getAgent().getId(), viewer.getId());
    }

    public Parcel ownedShipment(Long id, User viewer) {
        Parcel parcel = parcels.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found."));
        if (!canView(parcel, viewer)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access this shipment.");
        }
        return parcel;
    }

    public List<TrackingHistory> eventsForViewer(Long id, User viewer) {
        return events(ownedShipment(id, viewer));
    }

    public List<Parcel> shipmentsFor(User user) {
        if (user.getRole() == User.Role.ADMIN) {
            return all();
        }
        if (user.getRole() == User.Role.RECEIVER) {
            return receiverParcels(user);
        }
        if (user.getRole() == User.Role.DELIVERY_AGENT) {
            return agentParcels(user);
        }
        return customerParcels(user);
    }

    public String risk(Parcel parcel) {
        if (parcel.getStatus() == Parcel.Status.DELAYED) {
            return "HIGH RISK";
        }
        if (parcel.getStatus() == Parcel.Status.IN_TRANSIT && parcel.getExpectedDelivery() != null
                && parcel.getExpectedDelivery().isBefore(LocalDate.now().plusDays(1))) {
            return "MEDIUM RISK";
        }
        return "LOW RISK";
    }

    private void calculateEstimateAndPrice(Parcel parcel) {
        double multiplier = parcel.getDeliveryType() == Parcel.DeliveryType.SAME_DAY ? 2.3
                : parcel.getDeliveryType() == Parcel.DeliveryType.EXPRESS ? 1.5 : 1;
        parcel.setPrice(BigDecimal.valueOf(120 + (parcel.getWeight() * 55))
                .multiply(BigDecimal.valueOf(multiplier)).setScale(2, java.math.RoundingMode.HALF_UP));
        int days = parcel.getDeliveryType() == Parcel.DeliveryType.SAME_DAY ? 0
                : parcel.getDeliveryType() == Parcel.DeliveryType.EXPRESS ? 1 : 3;
        if (parcel.getDeliveryType() == Parcel.DeliveryType.SAME_DAY
                && LocalTime.now().isAfter(LocalTime.of(17, 0))) {
            days = 1;
        }
        parcel.setExpectedDelivery(LocalDate.now().plusDays(days));
        parcel.setEstimatedDeliveryStart(LocalTime.of(9, 0));
        parcel.setEstimatedDeliveryEnd(LocalTime.of(17, 0));
    }

    private String newTrackingNumber() {
        String trackingNumber;
        do {
            trackingNumber = "ST-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        } while (parcels.findByTrackingNumber(trackingNumber).isPresent());
        return trackingNumber;
    }

    private static boolean isSender(User.Role role) {
        return role == User.Role.SENDER || role == User.Role.CUSTOMER;
    }

    private static String normalizeEmail(String email) {
        if (email == null) {
            return null;
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static boolean contains(String value, String term) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(term);
    }

    public static String displayStatus(Parcel.Status status) {
        return status.name().replace('_', ' ').toLowerCase(Locale.ROOT);
    }
}
