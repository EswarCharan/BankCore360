package org.com.cts.notificationservice.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.com.cts.notificationservice.entity.Notification;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    /** SMTP-authenticated address — also used as the From so Gmail accepts the message. */
    @Value("${spring.mail.username}")
    private String fromAddress;

    private static final DateTimeFormatter TS_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public void send(String to, Notification notification) {

        if (to == null || to.isBlank()) {
            log.warn("Skipping email — recipient address is blank for notification id={}", notification.getId());
            return;
        }
//MIME- Multipurpose Internet Mail Extensions
        /*
        A MimeMessage object encapsulates an entire email with:
            Sender, recipient(s), CC, BCC
            Subject line
            Email body (plain text or HTML)
            Attachments
            Headers (metadata about the email)
            Encoding/charset
         */
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, false, "UTF-8");

            helper.setFrom(new InternetAddress(fromAddress, "BankCore360"));
            helper.setTo(to);
            helper.setSubject(notification.getTitle());
            helper.setText(buildHtmlBody(notification), true);

            log.info("Sending email from=[{}] to=[{}] subject=[{}]",
                    fromAddress, to, notification.getTitle());
            mailSender.send(mime);
            log.info("SMTP send returned cleanly for to=[{}] subject=[{}]",
                    to, notification.getTitle());
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new RuntimeException("Failed to build/send email: " + e.getMessage(), e);
        }
    }

    private String buildHtmlBody(Notification notification) {
        String title = escape(notification.getTitle());
        String body  = escape(notification.getMessage()).replace("\n", "<br>");
        String when  = notification.getCreatedAt() != null
                ? notification.getCreatedAt().format(TS_FMT)
                : "";

        return ""
            + "<!DOCTYPE html>"
            + "<html><body style=\"margin:0;padding:0;background:#f4f6f8;font-family:'Segoe UI',Arial,sans-serif;color:#1f2937;\">"
            + "  <div style=\"max-width:560px;margin:24px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;\">"
            + "    <div style=\"background:#0a3d62;color:#ffffff;padding:18px 24px;\">"
            + "      <div style=\"font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8;\">BankCore<span style=\"color:#93c5fd;\">360</span></div>"
            + "      <div style=\"font-size:22px;font-weight:700;margin-top:4px;\">" + title + "</div>"
            + "    </div>"
            + "    <div style=\"padding:24px;font-size:15px;line-height:1.6;\">"
            + "      <p style=\"margin:0 0 16px;\">Dear Customer,</p>"
            + "      <p style=\"margin:0 0 16px;\">" + body + "</p>"
            + "      <p style=\"margin:0;color:#6b7280;font-size:13px;\">"
            + "        If you did not expect this update, please contact your branch."
            + "      </p>"
            + "    </div>"
            + "    <div style=\"padding:14px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;\">"
            + "      " + (when.isEmpty() ? "" : "Sent " + when + " &middot; ")
            + "      This is an automated message from BankCore360. Please do not reply."
            + "    </div>"
            + "  </div>"
            + "</body></html>";
    }

    private String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
