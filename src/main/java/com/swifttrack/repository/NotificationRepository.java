package com.swifttrack.repository;
import com.swifttrack.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface NotificationRepository extends JpaRepository<Notification,Long> {
    List<Notification> findTop6ByUserOrderByCreatedAtDesc(User user);
    long countByUserAndReadFlagFalse(User user);
    java.util.Optional<Notification> findByIdAndUser(Long id, User user);
}