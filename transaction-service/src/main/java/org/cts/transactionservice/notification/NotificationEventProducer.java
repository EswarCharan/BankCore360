package org.cts.transactionservice.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventProducer {

    private final KafkaTemplate<String, NotificationEvent> kafkaTemplate;

    private static final String TOPIC = "notification-events";

    /** Best-effort: a Kafka failure must NOT roll back the calling business flow. */
    public void publish(NotificationEvent event) {
        try {
            String key = event.getCustomerId() != null ? event.getCustomerId().toString() : null;
            kafkaTemplate.send(TOPIC, key, event);
            log.info("Published notification event [{}] for customer [{}]",
                    event.getEventType(), event.getCustomerId());
        } catch (Exception e) {
            log.warn("Kafka publish failed for event [{}], customer [{}]: {}",
                    event.getEventType(), event.getCustomerId(), e.getMessage());
        }
    }
}
