package com.swifttrack.repository;
import com.swifttrack.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface TrackingRepository extends JpaRepository<TrackingHistory,Long> { List<TrackingHistory> findByParcelOrderByTimestampAsc(Parcel p); }