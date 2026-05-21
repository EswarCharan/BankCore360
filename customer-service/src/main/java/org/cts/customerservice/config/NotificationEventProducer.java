package org.cts.customerservice.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.customerservice.dto.NotificationEvent;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventProducer {

    private final KafkaTemplate<String, NotificationEvent> kafkaTemplate;

    private static final String TOPIC = "notification-events";

    /**
     * Best-effort publish: a Kafka failure must NOT roll back the calling
     * @Transactional method (e.g. customer registration). We log and move on.
     */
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
