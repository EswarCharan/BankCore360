package org.cts.transactionservice.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Schema MUST match notification-service's NotificationEvent so the Kafka
 * consumer in notification-service can deserialize it correctly.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationEvent {
    private String eventType;
    private Long customerId;
    private Map<String, Object> data;
    private LocalDateTime timestamp;
}
