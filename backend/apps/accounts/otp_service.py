from datetime import timedelta
import logging
from django.db import transaction
from django.utils import timezone
from accounts.models import EmailOTP, User, AuditLog, PendingRegistration, UserRole, AccountStatus
from accounts.email_service import send_verification_email
from pharmacies.models import Pharmacy, PharmacyStatus

logger = logging.getLogger(__name__)

RESEND_COOLDOWN_SECONDS = 60
MAX_HOURLY_REQUESTS = 5


def _generate_unique_username(email: str, preferred: str = '') -> str:
    base_username = (preferred or email.split('@')[0]).strip()[:120] or 'user'
    username = base_username
    counter = 1
    while User.objects.filter(username=username).exists():
        username = f"{base_username}_{counter}"
        counter += 1
    return username


def send_verification_otp(
    email: str,
    purpose: str = 'REGISTRATION',
    user: User = None,
    is_resend: bool = False,
    recipient_name: str = '',
) -> tuple[bool, str, int]:
    """
    Validates anti-abuse rate limits, generates a 6-digit OTP (5-minute validity),
    stores its SHA-256 hash, and sends the branded verification email.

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
        return False, f"Please wait {remaining} seconds before requesting another verification code.", remaining

    # 2. Check Hourly Anti-Abuse Limit
    hourly_count = EmailOTP.objects.filter(
        email=clean_email,
        purpose=purpose,
        created_at__gte=now - timedelta(hours=1)
    ).count()

    if hourly_count >= MAX_HOURLY_REQUESTS:
        return False, "Hourly verification code limit reached. Please wait before trying again.", 3600

    # 3. Generate 6-digit OTP and store SHA-256 hash (5-minute validity)
    raw_otp, _otp_record = EmailOTP.create_otp_for_email(
        email=clean_email,
        purpose=purpose,
        user=user,
        validity_minutes=5
    )

    # 4. Dispatch Branded Email (HTML + Plain Text)
    display_name = recipient_name or ((user.first_name or user.username) if user else '')
    sent, err_msg = send_verification_email(
        recipient_email=clean_email,
        otp_code=raw_otp,
        recipient_name=display_name,
        is_resend=is_resend,
        expiry_minutes=5,
    )

    if sent:
        return (
            True,
            "A 6-digit verification code has been sent to your email address. It expires in 5 minutes.",
            RESEND_COOLDOWN_SECONDS,
        )

    logger.error("Failed to deliver verification email to %s", clean_email)
    return False, err_msg or "Failed to deliver verification email. Please try resending in a moment.", 0


def verify_customer_otp(email: str, candidate_code: str, purpose: str = 'REGISTRATION') -> tuple[bool, str, User | None]:
    """
    Verifies candidate OTP against latest active SHA-256 hash for email.
    If a PendingRegistration exists, creates the permanent User (and PENDING Pharmacy for owners)
    only after successful email verification.
    Does NOT alter pharmacy verification_status (which requires Super Admin license approval).
    """
    clean_email = email.strip().lower()
    PendingRegistration.cleanup_expired()

    otp_record = EmailOTP.objects.filter(
        email=clean_email,
        purpose=purpose,
        is_used=False
    ).order_by('-created_at').first()

    if not otp_record:
        return False, "No active verification code found for this email. Please request a new code.", None

    is_valid, msg = otp_record.verify(candidate_code)
    if not is_valid:
        return False, msg, None

    with transaction.atomic():
        pending = PendingRegistration.objects.filter(
            email__iexact=clean_email
        ).order_by('-created_at').first()

        user = User.objects.filter(email__iexact=clean_email).first()

        if pending and not user:
            if pending.is_expired:
                pending.delete()
                return False, "Your pending registration has expired after 24 hours. Please register again.", None

            preferred_username = (pending.pharmacy_payload or {}).get('preferred_username', '')
            username = _generate_unique_username(clean_email, preferred=preferred_username)

            user = User(
                username=username,
                email=clean_email,
                first_name=pending.first_name,
                last_name=pending.last_name,
                phone_number=pending.phone_number,
                city=pending.city,
                area=pending.area,
                role=pending.role,
                is_email_verified=True,
                is_active=True,
                account_status=AccountStatus.ACTIVE,
            )
            user.password = pending.password_hash
            user.save()

            if pending.role == UserRole.PHARMACY_OWNER and pending.pharmacy_payload:
                p_data = pending.pharmacy_payload
                Pharmacy.objects.create(
                    owner=user,
                    name=p_data['pharmacy_name'],
                    license_number=p_data['license_number'],
                    phone_number=p_data.get('pharmacy_phone') or pending.phone_number,
                    email=p_data.get('store_email') or clean_email,
                    address=p_data['pharmacy_address'],
                    city=p_data.get('pharmacy_city') or pending.city,
                    area=p_data.get('pharmacy_area') or pending.area,
                    latitude=p_data.get('latitude'),
                    longitude=p_data.get('longitude'),
                    opening_time=p_data.get('opening_time') or '08:00:00',
                    closing_time=p_data.get('closing_time') or '23:00:00',
                    verification_status=PharmacyStatus.PENDING,
                    is_active=True,
                )

            pending.delete()

            AuditLog.log_action(
                action='USER_EMAIL_VERIFIED',
                user=user,
                target_type='User',
                target_id=user.id,
                details={'email': clean_email, 'purpose': purpose, 'role': user.role, 'from_pending': True}
            )
            return True, "Email verified successfully! Your account is now active.", user

        if user:
            user.is_email_verified = True
            user.is_active = True
            if user.account_status == AccountStatus.DEACTIVATED:
                user.account_status = AccountStatus.ACTIVE
            user.save(update_fields=['is_email_verified', 'is_active', 'account_status'])

            AuditLog.log_action(
                action='USER_EMAIL_VERIFIED',
                user=user,
                target_type='User',
                target_id=user.id,
                details={'email': clean_email, 'purpose': purpose, 'role': user.role}
            )

    return True, "Email verified successfully! Your account is now active.", user
