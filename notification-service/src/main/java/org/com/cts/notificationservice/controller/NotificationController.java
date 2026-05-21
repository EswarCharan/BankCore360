package org.com.cts.notificationservice.controller;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.com.cts.notificationservice.dto.NotificationEvent;
import org.com.cts.notificationservice.dto.NotificationResponse;
import org.com.cts.notificationservice.repository.NotificationRepository;
import org.com.cts.notificationservice.service.NotificationProcessor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository repository;
    private final NotificationProcessor notificationProcessor;

    @PostMapping("/send")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> sendNotification(@RequestBody NotificationEvent event) {
        notificationProcessor.process(event);
        return ResponseEntity.status(HttpStatus.ACCEPTED).build();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'CSR')")
    public List<NotificationResponse> getNotifications(@RequestParam Long customerId) {
        return repository.findByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream()
                .map(notification -> NotificationResponse.builder()
                        .id(notification.getId())
                        .type(notification.getType())
                        .title(notification.getTitle())
                        .message(notification.getMessage())
                        .read(notification.isReadFlag())
                        .createdAt(notification.getCreatedAt())
                        .build()
                ).toList();
    }

    @GetMapping("/unread-count")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'CSR')")
    public Map<String, Long> unreadCount(@RequestParam Long customerId) {
        return Map.of("count", repository.countByCustomerIdAndReadFlagFalse(customerId));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'CSR')")
    public ResponseEntity<Void> markRead(@PathVariable Long id) {
        repository.markReadById(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    @Transactional
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'CSR')")
    public ResponseEntity<Void> markAllRead(@RequestParam Long customerId) {
        repository.markAllReadForCustomer(customerId);
        return ResponseEntity.noContent().build();
    }
}
