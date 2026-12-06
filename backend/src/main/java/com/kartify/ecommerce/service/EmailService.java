package com.kartify.ecommerce.service;

import com.kartify.ecommerce.exception.ApiException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String mailUsername;
    private final String mailPassword;
    private final String fromAddress;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${spring.mail.password:}") String mailPassword,
            @Value("${kartify.mail.from:no-reply@kartify.in}") String fromAddress) {
        this.mailSender = mailSender;
        this.mailUsername = mailUsername != null ? mailUsername.trim() : "";
        this.mailPassword = mailPassword != null ? mailPassword.trim() : "";
        this.fromAddress = (fromAddress != null && !fromAddress.isBlank()) ? fromAddress.trim() : this.mailUsername;
    }

    public boolean isConfigured() {
        return !mailUsername.isBlank()
                && !mailPassword.isBlank()
                && !mailUsername.contains("your_gmail")
                && !mailPassword.contains("your_16_digit");
    }

    public void sendOtpEmailRequired(
            String toEmail,
            String recipientName,
            String subject,
            String heading,
            String details,
            String otp,
            int expiryMinutes) {
        if (!isConfigured()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Real Email OTP is not configured yet. Please set MAIL_USERNAME and MAIL_PASSWORD (Gmail App Password) in kartify-ecommerce/.env and restart backend."
            );
        }
        try {
            sendHtmlEmail(
                    toEmail,
                    subject,
                    buildHtmlBody(recipientName, heading, details, otp, expiryMinutes)
            );
        } catch (Exception ex) {
            log.error("Failed to send OTP email to {}: {}", toEmail, ex.getMessage());
            throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "Could not send OTP email to " + toEmail + ". Check Gmail App Password / internet connection."
            );
        }
    }

    public void sendEmailIfConfigured(
            String toEmail,
            String recipientName,
            String subject,
            String heading,
            String details,
            String highlightCode) {
        if (!isConfigured() || toEmail == null || toEmail.isBlank()) {
            return;
        }
        try {
            sendHtmlEmail(
                    toEmail,
                    subject,
                    buildHtmlBody(recipientName, heading, details, highlightCode, 0)
            );
        } catch (Exception ex) {
            log.warn("Non-blocking transactional email failed for {}: {}", toEmail, ex.getMessage());
        }
    }

    private void sendHtmlEmail(String toEmail, String subject, String htmlContent) throws Exception {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
        String sender = !fromAddress.isBlank() ? fromAddress : mailUsername;
        helper.setFrom(sender, "Kartify Store");
        helper.setTo(toEmail.trim());
        helper.setSubject(subject);
        helper.setText(htmlContent, true);
        mailSender.send(message);
    }

    private String buildHtmlBody(
            String recipientName,
            String heading,
            String details,
            String code,
            int expiryMinutes) {
        String safeName = (recipientName != null && !recipientName.isBlank()) ? escapeHtml(recipientName) : "Customer";
        String safeHeading = escapeHtml(heading);
        String safeDetails = escapeHtml(details);
        String codeBlock = (code != null && !code.isBlank())
                ? """
                  <div style="margin:22px 0;padding:18px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;text-align:center;">
                    <div style="font-size:12px;text-transform:uppercase;letter-spacing:1.2px;color:#1d4ed8;font-weight:700;margin-bottom:6px;">
                      Verification OTP
                    </div>
                    <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#0f172a;font-family:monospace;">
                      %s
                    </div>
                    %s
                  </div>
                  """.formatted(
                        escapeHtml(code),
                        expiryMinutes > 0
                                ? "<div style=\"font-size:12px;color:#475569;margin-top:8px;\">Valid for " + expiryMinutes + " minutes. Never share this OTP with anyone.</div>"
                                : ""
                )
                : "";

        return """
               <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:540px;margin:0 auto;padding:20px;background:#f8fafc;">
                 <div style="background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
                   <div style="background:#0f172a;color:#ffffff;padding:18px 22px;font-size:18px;font-weight:800;">
                     Kartify <span style="color:#fbbf24;">Plus</span>
                   </div>
                   <div style="padding:24px 22px;color:#0f172a;line-height:1.55;">
                     <h2 style="margin:0 0 10px;font-size:18px;color:#0f172a;">%s</h2>
                     <p style="margin:0 0 12px;font-size:14px;color:#334155;">Hi %s,</p>
                     <p style="margin:0 0 12px;font-size:14px;color:#334155;">%s</p>
                     %s
                     <p style="margin:18px 0 0;font-size:12px;color:#64748b;">
                       If you did not request this, you can safely ignore this email.
                     </p>
                   </div>
                 </div>
               </div>
               """.formatted(safeHeading, safeName, safeDetails, codeBlock);
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
