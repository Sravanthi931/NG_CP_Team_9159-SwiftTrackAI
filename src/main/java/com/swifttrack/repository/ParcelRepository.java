package com.swifttrack.repository;
import com.swifttrack.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ParcelRepository extends JpaRepository<Parcel,Long> {
    Optional<Parcel> findByTrackingNumber(String trackingNumber);
    Optional<Parcel> findByTrackingNumberIgnoreCase(String trackingNumber);
    List<Parcel> findByCustomerOrderByBookedAtDesc(User customer);
    List<Parcel> findByReceiverEmailIgnoreCaseOrderByBookedAtDesc(String receiverEmail);
    List<Parcel> findByAgentOrderByBookedAtDesc(User agent);
    long countByStatus(Parcel.Status status);
}