package org.com.cts.notificationservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.com.cts.notificationservice.client.CustomerFeignClient;
import org.com.cts.notificationservice.dto.CustomerNotificationProfile;
import org.com.cts.notificationservice.dto.NotificationEvent;
import org.com.cts.notificationservice.entity.Notification;
import org.com.cts.notificationservice.enums.NotificationType;
import org.com.cts.notificationservice.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationProcessor {

    private final CustomerFeignClient customerClient;
    private final EmailService emailService;
    private final NotificationRepository repository;

    /**
     * Save-first, deliver-best-effort. Email failures (e.g. Gmail SMTP rejecting
     * the app password) must NOT roll back the persisted notification — the UI
     * bell must still see it.
     *
     * Transaction events (TRANSACTION_SUCCESS/FAILED/BOUNCED) are persisted too so they
     * show up in the customer's notification bell — email is skipped for those
     * to avoid mail-flooding on every transfer.
     */
    public void process(NotificationEvent event) {
        log.info("Processing notification event [{}] for customer [{}]",
                event.getEventType(), event.getCustomerId());

        CustomerNotificationProfile profile = fetchProfile(event.getCustomerId());

        String title = buildTitle(event);
        String message = buildMessage(event);

        // 1) Persist FIRST in its own transaction so a downstream failure
        //    (email server down) can't roll back the save.
        Notification saved;
        try {
            saved = saveNotification(event, title, message);
        } catch (Exception e) {
            log.error("Failed to save notification for event [{}], customer [{}]: {}",
                    event.getEventType(), event.getCustomerId(), e.getMessage(), e);
            return;
        }

        // 2) Best-effort email — skipped for high-frequency transaction events.
        if (event.isTransactionEvent()) return;
        if (profile == null || profile.getEmail() == null || profile.getEmail().isBlank()) {
            log.warn("No email available for customer [{}] — skipping email send",
                    event.getCustomerId());
            return;
        }
        try {
            emailService.send(profile.getEmail(), saved);
            log.info("Email sent to [{}] for event [{}]", profile.getEmail(), event.getEventType());
        } catch (Exception e) {
            log.warn("Email send failed for [{}] event [{}]: {}",
                    profile.getEmail(), event.getEventType(), e.getMessage());
        }
    }

    private CustomerNotificationProfile fetchProfile(Long customerId) {
        try {
            return customerClient.getProfile(customerId);
        } catch (Exception e) {
            log.warn("Failed to fetch notification profile for customer [{}]: {} — falling back to no-contact profile",
                    customerId, e.getMessage());
            return CustomerNotificationProfile.builder()
                    .customerId(customerId)
                    .build();
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Notification saveNotification(NotificationEvent event, String title, String message) {

        Notification notification = Notification.builder()
                .customerId(event.getCustomerId())
                .type(NotificationType.valueOf(event.getEventType()))
                .title(title)
                .message(message)
                .createdAt(LocalDateTime.now())
                .readFlag(false)
                .build();

        return repository.save(notification);
    }

    private String buildTitle(NotificationEvent event) {
        return switch (event.getEventType()) {
            case "CUSTOMER_REGISTERED" -> "Welcome to Our Bank";
            case "KYC_APPROVED" -> "KYC Approved";
            case "KYC_REJECTED" -> "KYC Rejected";
            case "ACCOUNT_CREATED" -> "Account Created";
            case "LOAN_APPROVED" -> "Loan Approved";
            case "LOAN_REJECTED" -> "Loan Rejected";
            case "LOAN_DUE" -> "Loan EMI Due";
            case "PAYMENT_FAILED" -> "Payment Failed";
            case "TRANSACTION_SUCCESS" -> "Transaction Successful";
            case "TRANSACTION_FAILED" -> "Transaction Failed";
            case "TRANSACTION_BOUNCED" -> "Transaction Bounced";
            default -> "Notification";
        };
    }

    private String buildMessage(NotificationEvent event) {

        Map<String, Object> data = event.getData();

        return switch (event.getEventType()) {
            case "CUSTOMER_REGISTERED" ->
                    "Your registration was successful. Welcome aboard!";

            case "KYC_APPROVED" ->
                    "Your KYC has been approved successfully.";

            case "KYC_REJECTED" ->
                    "Your KYC was rejected. Please re-upload valid documents.";

            case "ACCOUNT_CREATED" ->
                    "Your bank account has been created successfully.";

            case "LOAN_APPROVED" ->
                    "Comgratulations!! Your loan of ₹" + data.get("loanAmount") + " has been approved. Hope you have great experience with pur bank .";

            case "LOAN_REJECTED" ->
                    "Sorry,we tried to process your request but unfortunately , Your loan application has been rejected.";

            case "LOAN_DUE" ->
                    "EMI of ₹" + data.get("emi") +
                            " is due on " + data.get("dueDate") + ".";

            case "PAYMENT_FAILED" ->
                    "Loan EMI payment failed due to insufficient balance.";

            case "TRANSACTION_SUCCESS" -> "Transaction Successful of amount "+data.get("amount");

            case "TRANSACTION_FAILED" -> "Transaction Failed";

            case "TRANSACTION_BOUNCED" -> "Transaction of amount " + data.get("amount")
                    + " bounced due to insufficient balance.";

            default ->
                    "You have a new notification.";
        };
    }
}
