from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from datetime import timedelta
import logging
from accounts.models import EmailOTP, User, AuditLog

logger = logging.getLogger(__name__)

RESEND_COOLDOWN_SECONDS = 60
MAX_HOURLY_REQUESTS = 5


def send_verification_otp(email: str, purpose: str = 'REGISTRATION', user: User = None) -> tuple[bool, str, int]:
    """
    Validates anti-abuse rate limits, generates a 6-digit OTP, stores its SHA-256 hash,
    and sends the verification email to the user.

    Returns:
        (success: bool, message: str, cooldown_remaining: int)
    """
    clean_email = email.strip().lower()
    now = timezone.now()

    # 1. Check Cooldown (prevent rapid button spamming)
    recent_otp = EmailOTP.objects.filter(
        email=clean_email,
        purpose=purpose,
        created_at__gte=now - timedelta(seconds=RESEND_COOLDOWN_SECONDS)
    ).order_by('-created_at').first()

    if recent_otp:
        elapsed = int((now - recent_otp.created_at).total_seconds())
        remaining = max(1, RESEND_COOLDOWN_SECONDS - elapsed)
        return False, f"Please wait {remaining} seconds before requesting another code.", remaining

    # 2. Check Hourly Anti-Abuse Limit
    hourly_count = EmailOTP.objects.filter(
        email=clean_email,
        purpose=purpose,
        created_at__gte=now - timedelta(hours=1)
    ).count()

    if hourly_count >= MAX_HOURLY_REQUESTS:
        return False, "Hourly verification code limit reached. Please wait before trying again to prevent email abuse.", 3600

    # 3. Generate 6-digit OTP and store SHA-256 hash
    raw_otp, otp_record = EmailOTP.create_otp_for_email(
        email=clean_email,
        purpose=purpose,
        user=user,
        validity_minutes=5
    )

    # 4. Dispatch Email
    subject = f"Your DispensaryCare Verification Code: {raw_otp}"
    message = (
        f"Hello,\n\n"
        f"Your verification code for DispensaryCare is: {raw_otp}\n\n"
        f"This code will expire in 5 minutes.\n"
        f"Do not share this code with anyone. DispensaryCare staff will never ask for your verification code.\n\n"
        f"If you did not request this code, please ignore this email.\n\n"
        f"Warm regards,\n"
        f"The DispensaryCare Team\n"
        f"Namal University Mianwali"
    )
    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'DispensaryCare <noreply@dispensarycare.com>')

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[clean_email],
            fail_silently=False
        )
        return True, "A 6-digit verification code has been sent to your email address.", RESEND_COOLDOWN_SECONDS
    except Exception as exc:
        logger.error(f"Failed to deliver verification email to {clean_email}: {exc}")
        # In case SMTP is misconfigured, provide a clear actionable error message
        return False, f"Email delivery failed. Please verify SMTP configuration: {str(exc)}", 0


def verify_customer_otp(email: str, candidate_code: str, purpose: str = 'REGISTRATION') -> tuple[bool, str, User | None]:
    """
    Verifies candidate OTP against latest active SHA-256 hash for email.
    If valid, marks user's email as verified and activates account.

    Returns:
        (success: bool, message: str, user: User | None)
    """
    clean_email = email.strip().lower()

    otp_record = EmailOTP.objects.filter(
        email=clean_email,
        purpose=purpose,
        is_used=False
    ).order_by('-created_at').first()

    if not otp_record:
        return False, "No active verification code found for this email. Please request a new one.", None

    is_valid, msg = otp_record.verify(candidate_code)
    if not is_valid:
        return False, msg, None

    # Link & activate User
    user = User.objects.filter(email__iexact=clean_email).first()
    if user:
        user.is_email_verified = True
        user.is_active = True
        user.save(update_fields=['is_email_verified', 'is_active'])

        AuditLog.log_action(
            action='CUSTOMER_EMAIL_VERIFIED',
            user=user,
            target_type='User',
            target_id=user.id,
            details={'email': clean_email, 'purpose': purpose}
        )

    return True, "Email verified successfully! You can now log in and place medicine orders.", user
