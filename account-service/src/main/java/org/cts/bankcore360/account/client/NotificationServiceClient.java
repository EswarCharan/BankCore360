package org.cts.bankcore360.account.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "notification-service")
public interface NotificationServiceClient {

    @PostMapping("/notifications/send")
    void sendNotification(@RequestBody NotificationEvent event);

    record NotificationEvent(
            Long recipientUserId,
            String recipientEmail,
            String notificationType,
            String subject,
            String message
    ) {}
}
