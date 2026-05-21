package com.cts.loanservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "notification-service", contextId = "notification-service-loan-client")
public interface NotificationServiceClient {

    @PostMapping("/notifications/send")
    void sendNotification(@RequestBody NotificationEvent event);

    record NotificationEvent(
            String type,
            String recipient,
            String subject,
            String message,
            Long referenceId
    ) {}
}
