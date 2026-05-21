package org.cts.customerservice.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.cts.customerservice.dto.CustomerNotificationResponse;
import org.cts.customerservice.entity.Customer;
import org.cts.customerservice.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CustomerNotificationService {

    private final CustomerRepository customerRepository;

    @Transactional(readOnly = true)
    public CustomerNotificationResponse getNotificationProfile(Long customerId) {

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new EntityNotFoundException("Customer not found"));

        return CustomerNotificationResponse.builder()
                .customerId(customer.getCustomerId())
                .name(customer.getFullName())
                .email(customer.getInfo().getEmail())
                .build();
    }
}
