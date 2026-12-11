package com.swifttrack.repository;
import com.swifttrack.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface UserRepository extends JpaRepository<User,Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByPasswordResetTokenHash(String passwordResetTokenHash);
    long countByRole(User.Role role);
}