import html
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Dict, Optional
import httpx
import structlog
from app.core.config import settings

logger = structlog.get_logger()


class EmailService:
    def _send_via_brevo(self, to_email: str, subject: str, html_content: str, reply_to: Optional[str] = None) -> bool:
        api_key = (settings.BREVO_API_KEY or "").strip()
        if not api_key:
            return False

        sender_email = (settings.SMTP_FROM or settings.SMTP_USER or "supportgetimageshare@gmail.com").strip()
        payload = {
            "sender": {"name": settings.SMTP_FROM_NAME, "email": sender_email},
            "to": [{"email": to_email}],
            "subject": subject,
            "htmlContent": html_content,
        }
        if reply_to:
            payload["replyTo"] = {"email": reply_to}

        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    "https://api.brevo.com/v3/smtp/email",
                    json=payload,
                    headers={
                        "api-key": api_key,
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                    },
                )
            if resp.status_code in (200, 201, 202):
                logger.info("email_sent_via_brevo", to=to_email, subject=subject)
                return True
            logger.error("brevo_email_failed", status=resp.status_code, body=resp.text[:300], to=to_email)
            return False
        except Exception as e:
            logger.error("brevo_email_network_error", error=str(e), to=to_email)
            return False

    def _send_html_email(self, to_email: str, subject: str, html_content: str, reply_to: Optional[str] = None):
        # 1. Prefer Brevo HTTPS API (Port 443 — never blocked on Render Free Tier)
        if (settings.BREVO_API_KEY or "").strip():
            return self._send_via_brevo(to_email, subject, html_content, reply_to)

        # 2. Fallback to direct SMTP (for local dev or paid Render instances)
        smtp_user = (settings.SMTP_USER or "").strip()
        smtp_password = (settings.SMTP_PASSWORD or "").strip()
        smtp_from = smtp_user or settings.SMTP_FROM

        if not smtp_user or not smtp_password:
            logger.info(
                "email_provider_not_configured_skipping",
                to=to_email,
                subject=subject,
            )
            return False

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{settings.SMTP_FROM_NAME} <{smtp_from}>"
            msg["To"] = to_email
            if reply_to:
                msg["Reply-To"] = reply_to

            msg.attach(MIMEText(html_content, "html"))

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                server.starttls()
                server.login(smtp_user, smtp_password)
                server.sendmail(smtp_from, to_email, msg.as_string())

            logger.info("email_sent_successfully", to=to_email, subject=subject)
            return True
        except Exception as e:
            logger.error("email_send_failed", error=str(e), to=to_email, subject=subject)
            return False

    def send_welcome_email(self, to_email: str, name: str):
        safe_name = html.escape(name or "there")
        subject = f"Welcome to ImageShare, {name}!"
        frontend_url = settings.FRONTEND_URL.rstrip("/")

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body {{
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                    background-color: #f8fafc;
                    margin: 0;
                    padding: 0;
                }}
                .container {{
                    max-width: 580px;
                    margin: 36px auto;
                    background-color: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 36px;
                }}
                .logo {{
                    font-size: 22px;
                    font-weight: 700;
                    color: #2563eb;
                    margin-bottom: 20px;
                }}
                .greeting {{
                    font-size: 18px;
                    font-weight: 600;
                    color: #0f172a;
                    margin-bottom: 14px;
                }}
                .body-text {{
                    font-size: 15px;
                    line-height: 1.6;
                    color: #334155;
                    margin-bottom: 20px;
                }}
                .cta-button {{
                    display: inline-block;
                    background-color: #2563eb;
                    color: #ffffff !important;
                    font-weight: 600;
                    text-decoration: none;
                    padding: 12px 24px;
                    border-radius: 8px;
                    margin-bottom: 22px;
                }}
                .footer {{
                    border-top: 1px solid #e2e8f0;
                    padding-top: 18px;
                    font-size: 13px;
                    color: #64748b;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="logo">ImageShare</div>
                <div class="greeting">Hi {safe_name},</div>
                <div class="body-text">
                    Welcome to ImageShare! Your workspace is ready for fast direct image URLs,
                    1-click background removal, pure white e-commerce product photos, and CSV link exports.
                </div>
                <a href="{frontend_url}/dashboard" class="cta-button">Open Your Dashboard</a>
                <div class="body-text">
                    Need help or want to upgrade your storage quota? Just reply to this email anytime.
                </div>
                <div class="footer">
                    Best regards,<br>
                    <strong>ImageShare Support</strong> (supportgetimageshare@gmail.com)
                </div>
            </div>
        </body>
        </html>
        """
        self._send_html_email(
            to_email=to_email,
            subject=subject,
            html_content=html_content,
            reply_to=settings.ADMIN_NOTIFY_EMAIL,
        )

    def send_owner_alert(
        self,
        subject: str,
        title: str,
        details: Dict[str, str],
        reply_to: Optional[str] = None,
    ):
        """Send an instant notification email to the site owner (supportgetimageshare@gmail.com)."""
        admin_email = (settings.ADMIN_NOTIFY_EMAIL or "").strip()
        if not admin_email:
            return

        frontend_url = settings.FRONTEND_URL.rstrip("/")
        rows_html = "".join(
            f"""
            <tr>
                <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-size: 13px; font-weight: 600; width: 36%;">{html.escape(str(k))}</td>
                <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; color: #0f172a; font-size: 13px;">{html.escape(str(v))}</td>
            </tr>
            """
            for k, v in details.items()
        )

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background: #f8fafc; margin: 0; padding: 24px;">
            <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px;">
                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #2563eb; margin-bottom: 8px;">
                    ImageShare Owner Alert
                </div>
                <h2 style="margin: 0 0 18px 0; font-size: 20px; color: #0f172a;">{html.escape(title)}</h2>
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 22px; border: 1px solid #e2e8f0; border-radius: 8px;">
                    {rows_html}
                </table>
                <a href="{frontend_url}/admin" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 10px 20px; border-radius: 8px;">
                    Open Admin Control Panel
                </a>
            </div>
        </body>
        </html>
        """

        self._send_html_email(
            to_email=admin_email,
            subject=subject,
            html_content=html_content,
            reply_to=reply_to,
        )
