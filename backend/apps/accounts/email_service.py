import logging
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape

logger = logging.getLogger(__name__)


def _get_logo_url() -> str:
    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
    return f"{frontend_url}/assets/logo.png"


def _build_branded_html(
    heading: str,
    greeting: str,
    intro_text: str,
    highlight_html: str,
    expiry_text: str,
    instructions_text: str,
    ignore_text: str,
) -> str:
    logo_url = escape(_get_logo_url())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{escape(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7FAF9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#172B35;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7FAF9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:20px;border:1px solid #E2E8F0;overflow:hidden;box-shadow:0 8px 24px rgba(23,43,53,0.06);">
          
          <!-- Header with DispensaryCare Logo -->
          <tr>
            <td style="background:linear-gradient(135deg,#F0FDF8 0%,#E6F7F1 100%);padding:28px 32px;text-align:center;border-bottom:1px solid #E2E8F0;">
              <img src="{logo_url}" alt="DispensaryCare" width="56" height="56" style="display:inline-block;width:56px;height:56px;object-fit:contain;border-radius:12px;background:#ffffff;padding:4px;border:1px solid #D1FAE5;" />
              <div style="margin-top:10px;font-size:22px;font-weight:800;letter-spacing:-0.4px;color:#172B35;">
                Dispensary<span style="color:#159B72;">Care</span>
              </div>
              <div style="font-size:12px;color:#64748B;margin-top:2px;">
                Your Health, Our Care
              </div>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:800;color:#172B35;">
                {escape(heading)}
              </h1>
              <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#475569;">
                {escape(greeting)}
              </p>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:#475569;">
                {escape(intro_text)}
              </p>

              <!-- Highlight Box (OTP or Reset Button) -->
              <div style="margin:0 0 22px 0;text-align:center;">
                {highlight_html}
              </div>

              <p style="margin:0 0 14px 0;font-size:13px;line-height:1.6;color:#087653;font-weight:600;background-color:#F0FDF8;border:1px solid #BBF7D0;border-radius:10px;padding:10px 14px;">
                {escape(expiry_text)}
              </p>

              <p style="margin:0 0 18px 0;font-size:13px;line-height:1.6;color:#64748B;">
                {escape(instructions_text)}
              </p>

              <hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0;" />

              <p style="margin:0;font-size:12px;line-height:1.6;color:#94A3B8;">
                {escape(ignore_text)}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#172B35;padding:18px 32px;text-align:center;">
              <div style="font-size:12px;color:#CBD5E1;font-weight:600;">
                DispensaryCare — Your Local Pharmacy Network
              </div>
              <div style="font-size:11px;color:#64748B;margin-top:4px;">
                Need help? Contact dispensarycare@gmail.com
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_branded_email(
    recipient_email: str,
    subject: str,
    plain_text: str,
    html_body: str,
) -> tuple[bool, str]:
    """
    Sends a multipart (plain text + HTML) email using the configured Django email backend.
    Never logs sensitive tokens or OTPs.
    """
    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'DispensaryCare <dispensarycare@gmail.com>')
    try:
        msg = EmailMultiAlternatives(
            subject=subject,
            body=plain_text,
            from_email=from_email,
            to=[recipient_email],
        )
        msg.attach_alternative(html_body, 'text/html')
        msg.send(fail_silently=False)
        return True, 'Email sent successfully.'
    except Exception as exc:
        logger.error("Email delivery failed for recipient %s: %s", recipient_email, type(exc).__name__)
        return False, f"Unable to send email right now ({type(exc).__name__}). Please check email provider settings."


def send_verification_email(
    recipient_email: str,
    otp_code: str,
    recipient_name: str = '',
    is_resend: bool = False,
    expiry_minutes: int = 5,
) -> tuple[bool, str]:
    """
    Sends a branded verification OTP email (initial or resent).
    """
    greeting = f"Hello {recipient_name}," if recipient_name else "Hello,"
    if is_resend:
        subject = f"New DispensaryCare Verification Code: {otp_code}"
        heading = "Your New Verification Code"
        intro = "You requested a new email verification code for your DispensaryCare account. Use the 6-digit code below to verify your email address:"
    else:
        subject = f"Verify Your DispensaryCare Account: {otp_code}"
        heading = "Verify Your Email Address"
        intro = "Thank you for joining DispensaryCare! Please enter the 6-digit verification code below to activate your account:"

    highlight_html = (
        f'<div style="display:inline-block;background-color:#F0FDF8;border:2px dashed #159B72;'
        f'border-radius:14px;padding:16px 32px;font-family:monospace;font-size:30px;'
        f'font-weight:800;letter-spacing:8px;color:#087653;">{escape(otp_code)}</div>'
    )
    expiry_text = f"This code will expire in {expiry_minutes} minutes and can only be used once."
    instructions = (
        "Return to the DispensaryCare verification screen and enter this 6-digit code. "
        "Never share this code with anyone — DispensaryCare staff will never ask for it."
    )
    ignore_text = (
        "If you did not create a DispensaryCare account or request this code, you can safely ignore this email. "
        "Your account will not be activated without verification."
    )

    plain_text = (
        f"{heading}\n\n"
        f"{greeting}\n\n"
        f"{intro}\n\n"
        f"Verification Code: {otp_code}\n\n"
        f"{expiry_text}\n\n"
        f"{instructions}\n\n"
        f"{ignore_text}\n\n"
        f"Warm regards,\n"
        f"The DispensaryCare Team"
    )

    html_body = _build_branded_html(
        heading=heading,
        greeting=greeting,
        intro_text=intro,
        highlight_html=highlight_html,
        expiry_text=expiry_text,
        instructions_text=instructions,
        ignore_text=ignore_text,
    )

    return send_branded_email(recipient_email, subject, plain_text, html_body)


def send_staff_onboarding_email(
    recipient_email: str,
    staff_name: str,
    pharmacy_name: str,
    login_url: str,
    setup_url: str | None = None,
    temporary_password_note: str | None = None,
    can_change_password: bool = True,
) -> tuple[bool, str]:
    """
    Sends a branded onboarding / credential-setup email when a Pharmacy Owner
    creates or resets a staff member's account. Never sends existing passwords.
    """
    greeting = f"Hello {staff_name}," if staff_name else "Hello,"
    subject = f"Welcome to {pharmacy_name} on DispensaryCare"
    heading = f"Your Staff Account for {pharmacy_name}"
    intro = (
        f"Your pharmacy owner at {pharmacy_name} has set up your DispensaryCare staff account. "
        f"You can sign in at the Pharmacy Portal using your registered email address: {recipient_email}."
    )

    safe_login_url = escape(login_url)
    if setup_url and can_change_password:
        safe_setup_url = escape(setup_url)
        highlight_html = (
            f'<div style="margin-bottom:14px;">'
            f'<a href="{safe_setup_url}" style="display:inline-block;background:linear-gradient(135deg,#087653,#159B72);'
            f'color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 28px;border-radius:12px;">'
            f'Set Your Password &amp; Get Started</a></div>'
            f'<div style="font-size:12px;color:#475569;margin-top:8px;">'
            f'Pharmacy Portal: <a href="{safe_login_url}" style="color:#159B72;font-weight:600;">{safe_login_url}</a></div>'
        )
        expiry_text = "This password setup link expires in 30 minutes and can only be used once."
        instructions = (
            "1. Click 'Set Your Password' above (or use the temporary password provided by your pharmacy owner). "
            "2. Open the Pharmacy Portal and sign in with your email address and password."
        )
    else:
        highlight_html = (
            f'<div style="background-color:#F0FDF8;border:1px solid #BBF7D0;border-radius:12px;padding:16px 20px;text-align:left;font-size:13px;color:#172B35;">'
            f'<div><strong>Pharmacy:</strong> {escape(pharmacy_name)}</div>'
            f'<div style="margin-top:6px;"><strong>Login Email:</strong> {escape(recipient_email)}</div>'
            f'<div style="margin-top:6px;"><strong>Portal Link:</strong> <a href="{safe_login_url}" style="color:#159B72;font-weight:600;">{safe_login_url}</a></div>'
            f'</div>'
        )
        expiry_text = temporary_password_note or "Use the temporary password provided directly by your pharmacy owner to sign in."
        instructions = (
            "Open the Pharmacy Portal link above and sign in with your registered email address and the password provided by your pharmacy owner."
        )

    ignore_text = (
        "If you were not expecting a staff invitation from this pharmacy, please ignore this email or contact dispensarycare@gmail.com."
    )

    plain_text = (
        f"{heading}\n\n"
        f"{greeting}\n\n"
        f"{intro}\n\n"
        f"Pharmacy: {pharmacy_name}\n"
        f"Login Email: {recipient_email}\n"
        f"Pharmacy Portal: {login_url}\n"
        + (f"Password Setup Link: {setup_url}\n\n" if (setup_url and can_change_password) else "\n")
        + f"{expiry_text}\n\n"
        f"{instructions}\n\n"
        f"{ignore_text}\n\n"
        f"Warm regards,\n"
        f"The DispensaryCare Team"
    )

    html_body = _build_branded_html(
        heading=heading,
        greeting=greeting,
        intro_text=intro,
        highlight_html=highlight_html,
        expiry_text=expiry_text,
        instructions_text=instructions,
        ignore_text=ignore_text,
    )

    return send_branded_email(recipient_email, subject, plain_text, html_body)


def send_password_reset_email(
    recipient_email: str,
    reset_url: str,
    recipient_name: str = '',
    expiry_minutes: int = 30,
) -> tuple[bool, str]:
    """
    Sends a branded password reset email with a secure, single-use reset link.
    """
    greeting = f"Hello {recipient_name}," if recipient_name else "Hello,"
    subject = "Reset Your DispensaryCare Password"
    heading = "Password Reset Request"
    intro = "We received a request to reset the password for your DispensaryCare account. Click the button below to choose a new password:"

    safe_url = escape(reset_url)
    highlight_html = (
        f'<a href="{safe_url}" style="display:inline-block;background:linear-gradient(135deg,#087653,#159B72);'
        f'color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 32px;'
        f'border-radius:12px;box-shadow:0 4px 12px rgba(21,155,114,0.25);">'
        f'Reset My Password</a>'
        f'<div style="margin-top:12px;font-size:11px;color:#94A3B8;word-break:break-all;">'
        f'Or copy and paste this link into your browser:<br/>{safe_url}</div>'
    )
    expiry_text = f"This password reset link will expire in {expiry_minutes} minutes and can only be used once."
    instructions = (
        "After clicking the link, enter your new password (at least 8 characters) and confirm it. "
        "You can then sign in immediately with your new password."
    )
    ignore_text = (
        "If you did not request a password reset, please ignore this email. "
        "Your current password will remain unchanged and your account is safe."
    )

    plain_text = (
        f"{heading}\n\n"
        f"{greeting}\n\n"
        f"{intro}\n\n"
        f"Reset Link: {reset_url}\n\n"
        f"{expiry_text}\n\n"
        f"{instructions}\n\n"
        f"{ignore_text}\n\n"
        f"Warm regards,\n"
        f"The DispensaryCare Team"
    )

    html_body = _build_branded_html(
        heading=heading,
        greeting=greeting,
        intro_text=intro,
        highlight_html=highlight_html,
        expiry_text=expiry_text,
        instructions_text=instructions,
        ignore_text=ignore_text,
    )

    return send_branded_email(recipient_email, subject, plain_text, html_body)


def send_staff_onboarding_email(
    recipient_email: str,
    staff_name: str,
    pharmacy_name: str,
    login_url: str,
    setup_url: str | None = None,
    temporary_password_note: str | None = None,
    can_change_password: bool = True,
) -> tuple[bool, str]:
    """
    Sends a branded onboarding / credential-setup email when a Pharmacy Owner
    creates or resets a staff member's account. Never sends existing passwords.
    """
    greeting = f"Hello {staff_name}," if staff_name else "Hello,"
    subject = f"Welcome to {pharmacy_name} on DispensaryCare"
    heading = f"Your Staff Account for {pharmacy_name}"
    intro = (
        f"Your pharmacy owner at {pharmacy_name} has set up your DispensaryCare staff account. "
        f"You can sign in at the Pharmacy Portal using your registered email address: {recipient_email}."
    )

    safe_login_url = escape(login_url)
    if setup_url and can_change_password:
        safe_setup_url = escape(setup_url)
        highlight_html = (
            f'<div style="margin-bottom:14px;">'
            f'<a href="{safe_setup_url}" style="display:inline-block;background:linear-gradient(135deg,#087653,#159B72);'
            f'color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 28px;border-radius:12px;">'
            f'Set Your Password &amp; Get Started</a></div>'
            f'<div style="font-size:12px;color:#475569;margin-top:8px;">'
            f'Pharmacy Portal: <a href="{safe_login_url}" style="color:#159B72;font-weight:600;">{safe_login_url}</a></div>'
        )
        expiry_text = "This password setup link expires in 30 minutes and can only be used once."
        instructions = (
            "1. Click 'Set Your Password' above (or use the temporary password provided by your pharmacy owner). "
            "2. Open the Pharmacy Portal and sign in with your email address and password."
        )
    else:
        highlight_html = (
            f'<div style="background-color:#F0FDF8;border:1px solid #BBF7D0;border-radius:12px;padding:16px 20px;text-align:left;font-size:13px;color:#172B35;">'
            f'<div><strong>Pharmacy:</strong> {escape(pharmacy_name)}</div>'
            f'<div style="margin-top:6px;"><strong>Login Email:</strong> {escape(recipient_email)}</div>'
            f'<div style="margin-top:6px;"><strong>Portal Link:</strong> <a href="{safe_login_url}" style="color:#159B72;font-weight:600;">{safe_login_url}</a></div>'
            f'</div>'
        )
        expiry_text = temporary_password_note or "Use the temporary password provided directly by your pharmacy owner to sign in."
        instructions = (
            "Open the Pharmacy Portal link above and sign in with your registered email address and the password provided by your pharmacy owner."
        )

    ignore_text = (
        "If you were not expecting a staff invitation from this pharmacy, please ignore this email or contact dispensarycare@gmail.com."
    )

    plain_text = (
        f"{heading}\n\n"
        f"{greeting}\n\n"
        f"{intro}\n\n"
        f"Pharmacy: {pharmacy_name}\n"
        f"Login Email: {recipient_email}\n"
        f"Pharmacy Portal: {login_url}\n"
        + (f"Password Setup Link: {setup_url}\n\n" if (setup_url and can_change_password) else "\n")
        + f"{expiry_text}\n\n"
        f"{instructions}\n\n"
        f"{ignore_text}\n\n"
        f"Warm regards,\n"
        f"The DispensaryCare Team"
    )

    html_body = _build_branded_html(
        heading=heading,
        greeting=greeting,
        intro_text=intro,
        highlight_html=highlight_html,
        expiry_text=expiry_text,
        instructions_text=instructions,
        ignore_text=ignore_text,
    )

    return send_branded_email(recipient_email, subject, plain_text, html_body)
