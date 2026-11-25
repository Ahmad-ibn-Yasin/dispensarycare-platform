from django.utils import timezone
from datetime import timedelta
import logging
from accounts.models import EmailOTP, User, AuditLog
from accounts.email_service import send_verification_email

logger = logging.getLogger(__name__)

RESEND_COOLDOWN_SECONDS = 60
MAX_HOURLY_REQUESTS = 5


def send_verification_otp(
    email: str,
    purpose: str = 'REGISTRATION',
    user: User = None,
    is_resend: bool = False,
) -> tuple[bool, str, int]:
    """
    Validates anti-abuse rate limits, generates a 6-digit OTP, stores its SHA-256 hash,
    and sends the branded verification email to the user.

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
        return False, "Hourly verification code limit reached. Please wait before trying again.", 3600

    # 3. Generate 6-digit OTP and store SHA-256 hash
    raw_otp, _otp_record = EmailOTP.create_otp_for_email(
        email=clean_email,
        purpose=purpose,
        user=user,
        validity_minutes=5
    )

    # 4. Dispatch Branded Email (HTML + Plain Text)
    recipient_name = (user.first_name or user.username) if user else ''
    sent, err_msg = send_verification_email(
        recipient_email=clean_email,
        otp_code=raw_otp,
        recipient_name=recipient_name,
        is_resend=is_resend,
        expiry_minutes=5,
    )

    if sent:
        return True, "A 6-digit verification code has been sent to your email address.", RESEND_COOLDOWN_SECONDS

    logger.error("Failed to deliver verification email to %s", clean_email)
    return False, err_msg, 0


def verify_customer_otp(email: str, candidate_code: str, purpose: str = 'REGISTRATION') -> tuple[bool, str, User | None]:
    """
    Verifies candidate OTP against latest active SHA-256 hash for email.
    If valid, marks user's email as verified and activates account.
    Does NOT alter pharmacy verification_status (which requires Super Admin license approval).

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
            action='USER_EMAIL_VERIFIED',
            user=user,
            target_type='User',
            target_id=user.id,
            details={'email': clean_email, 'purpose': purpose, 'role': user.role}
        )

    return True, "Email verified successfully!", user
