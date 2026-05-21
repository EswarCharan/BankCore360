package org.com.cts.notificationservice.repository;

import org.com.cts.notificationservice.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    long countByCustomerIdAndReadFlagFalse(Long customerId);

    @Modifying
    @Query("UPDATE Notification n SET n.readFlag = true WHERE n.customerId = :customerId AND n.readFlag = false")
    void markAllReadForCustomer(@Param("customerId") Long customerId);

    @Modifying
    @Query("UPDATE Notification n SET n.readFlag = true WHERE n.id = :id")
    void markReadById(@Param("id") Long id);
}
