package org.com.cts.notificationservice.client;

import org.com.cts.notificationservice.dto.CustomerNotificationProfile;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "customer-service", path = "/api/v1")
public interface CustomerFeignClient {

    @GetMapping("/internal/customers/{customerId}/notification-profile")
    CustomerNotificationProfile getProfile(@PathVariable Long customerId);
}