package com.swifttrack.service;

import com.swifttrack.dto.AdminShipmentUpdateRequest;
import com.swifttrack.entity.*;
import com.swifttrack.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class SwiftTrackServiceTest {
    @Mock private UserRepository users;
    @Mock private ParcelRepository parcels;
    @Mock private TrackingRepository history;
    @Mock private NotificationRepository notifications;
    @Mock private PasswordEncoder encoder;
    @Mock private OpenRouteServiceClient routeClient;

    private SwiftTrackService service;

    @BeforeEach
    void setUp() {
        service = new SwiftTrackService(users, parcels, history, notifications, encoder, routeClient);
        lenient().when(parcels.save(any(Parcel.class))).thenAnswer(invocation -> invocation.getArgument(0));
        lenient().when(history.save(any(TrackingHistory.class))).thenAnswer(invocation -> invocation.getArgument(0));
        lenient().when(notifications.save(any(Notification.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void bookingLinksRegisteredReceiverAndStoresEstimatedWindow() {
        User sender = user(1L, "sender@example.com", User.Role.SENDER);
        User receiver = user(2L, "receiver@example.com", User.Role.RECEIVER);
        when(users.findByEmailIgnoreCase("receiver@example.com")).thenReturn(Optional.of(receiver));

        Parcel request = new Parcel();
        request.setSenderName("Sender");
        request.setSenderPhone("111");
        request.setSenderAddress("Pickup");
        request.setReceiverName("Receiver");
        request.setReceiverPhone("222");
        request.setReceiverEmail(" Receiver@Example.com ");
        request.setReceiverAddress("Delivery");
        request.setDescription("Parcel");
        request.setWeight(1.0);
        request.setDeliveryType(Parcel.DeliveryType.EXPRESS);

        Parcel booked = service.book(request, sender);

        assertTrue(booked.getTrackingNumber().matches("ST-[A-F0-9]{8}"));
        assertEquals(Parcel.Status.BOOKING_CONFIRMED, booked.getStatus());
        assertEquals("receiver@example.com", booked.getReceiverEmail());
        assertSame(receiver, booked.getReceiver());
        assertNotNull(booked.getExpectedDelivery());
        assertEquals(LocalTime.of(9, 0), booked.getEstimatedDeliveryStart());
        assertEquals(LocalTime.of(17, 0), booked.getEstimatedDeliveryEnd());
        verify(history).save(any(TrackingHistory.class));
        verify(notifications, times(2)).save(any(Notification.class));
    }

    @Test
    void adminCanEnterAnyLocationAndUpdateNotifiesSenderAndReceiver() {
        User sender = user(1L, "sender@example.com", User.Role.SENDER);
        User receiver = user(2L, "receiver@example.com", User.Role.RECEIVER);
        User admin = user(3L, "admin@example.com", User.Role.ADMIN);
        Parcel parcel = new Parcel();
        parcel.setTrackingNumber("ST-12345678");
        parcel.setCustomer(sender);
        parcel.setReceiver(receiver);
        parcel.setReceiverEmail(receiver.getEmail());
        parcel.setStatus(Parcel.Status.IN_TRANSIT);
        parcel.setCurrentLocation("Origin");
        parcel.setExpectedDelivery(LocalDate.now().plusDays(1));
        when(parcels.findById(7L)).thenReturn(Optional.of(parcel));

        AdminShipmentUpdateRequest update = new AdminShipmentUpdateRequest();
        update.setStatus(Parcel.Status.DELIVERED);
        update.setLocation("keesara");
        update.setExpectedDelivery(LocalDate.of(2026, 12, 10));
        update.setEstimatedDeliveryStart(LocalTime.of(21, 2));
        update.setEstimatedDeliveryEnd(LocalTime.of(21, 6));
        update.setRemarks("Updated by operations");

        Parcel updated = service.updateShipment(7L, update, admin);

        assertEquals(Parcel.Status.DELIVERED, updated.getStatus());
        assertEquals("keesara", updated.getCurrentLocation());
        assertEquals(LocalDate.of(2026, 12, 10), updated.getExpectedDelivery());
        assertNull(updated.getDelayReason());
        verify(history).save(argThat(event ->
                event.getStatus() == Parcel.Status.DELIVERED
                        && event.getLocation().equals("keesara")
                        && event.getDelayReason() == null));
        verify(notifications, times(2)).save(any(Notification.class));
        verifyNoInteractions(routeClient);
    }

    @Test
    void routeCheckpointsAreGeneratedOnceAndSavedOnTheParcel() {
        Parcel parcel = new Parcel();
        parcel.setSenderCity("Hyderabad");
        parcel.setReceiverCity("Bengaluru");
        List<String> checkpoints = List.of(
                "Jadcherla", "Kurnool", "Gooty", "Anantapur", "Penukonda", "Chikkaballapur");
        when(routeClient.checkpoints("Hyderabad", "Bengaluru")).thenReturn(checkpoints);

        assertEquals(checkpoints, service.routeCheckpoints(parcel));
        assertEquals(checkpoints, service.routeCheckpoints(parcel));

        verify(routeClient, times(1)).checkpoints("Hyderabad", "Bengaluru");
        verify(parcels, times(1)).save(parcel);
    }

    @Test
    void senderCannotReadAnotherSendersShipment() {
        User owner = user(1L, "owner@example.com", User.Role.SENDER);
        User other = user(2L, "other@example.com", User.Role.SENDER);
        Parcel parcel = new Parcel();
        parcel.setCustomer(owner);
        when(parcels.findById(7L)).thenReturn(Optional.of(parcel));

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> service.ownedShipment(7L, other));

        assertEquals(403, error.getStatusCode().value());
    }

    @Test
    void receiverRegistrationClaimsShipmentsMatchingItsEmail() {
        User receiver = new User("Receiver", "Receiver@Example.com", "222", "plaintext", User.Role.SENDER);
        ReflectionTestUtils.setField(receiver, "id", 4L);
        Parcel parcel = new Parcel();
        parcel.setTrackingNumber("ST-ABCDEF12");
        parcel.setReceiverEmail("receiver@example.com");
        when(users.findByEmailIgnoreCase("receiver@example.com")).thenReturn(Optional.empty());
        when(encoder.encode("plaintext")).thenReturn("encoded");
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(parcels.findByReceiverEmailIgnoreCaseOrderByBookedAtDesc("receiver@example.com"))
                .thenReturn(List.of(parcel));

        User registered = service.register(receiver, User.Role.RECEIVER);

        assertEquals(User.Role.RECEIVER, registered.getRole());
        assertEquals("receiver@example.com", registered.getEmail());
        assertEquals("encoded", registered.getPassword());
        assertSame(registered, parcel.getReceiver());
        verify(notifications).save(any(Notification.class));
    }

    @Test
    void senderRegistrationNormalizesEmailAndHashesPassword() {
        User sender = new User("Sender", " Sender@Example.com ", "111", "plaintext", User.Role.RECEIVER);
        when(users.findByEmailIgnoreCase("sender@example.com")).thenReturn(Optional.empty());
        when(encoder.encode("plaintext")).thenReturn("bcrypt-hash");
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User registered = service.register(sender, User.Role.SENDER);

        assertEquals("sender@example.com", registered.getEmail());
        assertEquals(User.Role.SENDER, registered.getRole());
        assertEquals("bcrypt-hash", registered.getPassword());
    }

    private static User user(Long id, String email, User.Role role) {
        User user = new User("Test User", email, "1234567890", "encoded", role);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
