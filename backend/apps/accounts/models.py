from django.db import models
from django.db.models import Q
from django.db.models.functions import Lower
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
import hashlib
import re
import secrets
import uuid
from datetime import timedelta
from django.conf import settings


def normalize_email_address(email: str | None) -> str:
    return (email or '').strip().lower()


def normalize_phone_number(phone: str | None) -> str | None:
    if not phone:
        return None
    cleaned = re.sub(r'[\s\-\(\)\.]+', '', str(phone).strip())
    if not cleaned:
        return None
    if cleaned.startswith('00'):
        cleaned = '+' + cleaned[2:]
    elif re.fullmatch(r'03\d{9}', cleaned):
        cleaned = '+92' + cleaned[1:]
    return cleaned


class UserRole(models.TextChoices):
    SUPERADMIN = 'SUPERADMIN', 'Super Admin'
    PHARMACY_OWNER = 'PHARMACY_OWNER', 'Pharmacy Owner'
    PHARMACY_EMPLOYEE = 'PHARMACY_EMPLOYEE', 'Pharmacy Employee'
    CUSTOMER = 'CUSTOMER', 'Customer'


class AccountStatus(models.TextChoices):
    ACTIVE = 'ACTIVE', 'Active'
    DEACTIVATED = 'DEACTIVATED', 'Deactivated'
    PASSWORD_CHANGE_REQUIRED = 'PASSWORD_CHANGE_REQUIRED', 'Password Change Required'
    DELETED = 'DELETED', 'Deleted / Archived'


class User(AbstractUser):
    """
    Custom User Model supporting Role-Based Access Control, Email Verification,
    and Google OAuth for DispensaryCare.
    """
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.CUSTOMER,
        db_index=True,
        help_text="Role determining platform permissions."
    )
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    area = models.CharField(max_length=100, blank=True, default='', help_text="Neighborhood or locality area.")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    profile_picture = models.ImageField(upload_to='profiles/', blank=True, null=True)
    
    # Verification & OAuth Flags
    is_email_verified = models.BooleanField(
        default=False,
        help_text="Designates whether the user's email address has been verified via OTP or Google OAuth."
    )
    google_id = models.CharField(
        max_length=255, 
        blank=True, 
        null=True, 
        unique=True,
        help_text="Unique Google Subject Identifier for OAuth linked accounts."
    )
    is_suspended = models.BooleanField(
        default=False,
        help_text="Designates whether this account has been suspended by a Super Admin."
    )
    suspension_reason = models.TextField(blank=True, default='')
    account_status = models.CharField(
        max_length=30,
        choices=AccountStatus.choices,
        default=AccountStatus.ACTIVE,
        db_index=True,
        help_text="Lifecycle status of the account (Active, Deactivated, Password Change Required, Deleted)."
    )
    deleted_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                Lower('email'),
                condition=~Q(email=''),
                name='unique_user_email_ci',
            ),
            models.UniqueConstraint(
                fields=['phone_number'],
                condition=Q(phone_number__isnull=False) & ~Q(phone_number=''),
                name='unique_user_phone_nonempty',
            ),
        ]

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

    @property
    def is_superadmin(self):
        return self.role == UserRole.SUPERADMIN or self.is_superuser

    @property
    def is_pharmacy_owner(self):
        return self.role == UserRole.PHARMACY_OWNER

    @property
    def is_pharmacy_employee(self):
        return self.role == UserRole.PHARMACY_EMPLOYEE

    @property
    def is_customer(self):
        return self.role == UserRole.CUSTOMER

    @property
    def pharmacy(self):
        """
        Returns the pharmacy associated with this user, whether as an owner or an employee.
        Returns None for Customers and Superadmins (or unassigned staff).
        """
        if self.role == UserRole.PHARMACY_OWNER:
            return getattr(self, 'owned_pharmacy', None)
        if self.role == UserRole.PHARMACY_EMPLOYEE and hasattr(self, 'employee_profile'):
            return self.employee_profile.pharmacy
        return None


class EmailOTP(models.Model):
    """
    Secure One-Time Password (OTP) model for Email Verification & Account Recovery.
    Stores cryptographic SHA-256 hash of OTP. Enforces 5-minute expiry and attempt limits.
    """
    PURPOSE_CHOICES = [
        ('REGISTRATION', 'Registration Verification'),
        ('PASSWORD_RESET', 'Password Reset'),
        ('EMAIL_CHANGE', 'Email Change Verification'),
    ]

    email = models.EmailField(db_index=True)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='email_otps'
    )
    otp_hash = models.CharField(max_length=128)
    purpose = models.CharField(max_length=30, choices=PURPOSE_CHOICES, default='REGISTRATION')
    attempts = models.PositiveIntegerField(default=0)
    max_attempts = models.PositiveIntegerField(default=5)
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField(db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Email OTP'
        verbose_name_plural = 'Email OTPs'

    def __str__(self):
        return f"OTP for {self.email} ({self.purpose}) - Used: {self.is_used}"

    @classmethod
    def hash_otp(cls, raw_otp: str) -> str:
        """Computes SHA-256 hash of plain OTP string."""
        return hashlib.sha256(raw_otp.strip().encode('utf-8')).hexdigest()

    @classmethod
    def create_otp_for_email(cls, email: str, purpose: str = 'REGISTRATION', user: User = None, validity_minutes: int = 5):
        """
        Generates a cryptographically strong 6-digit OTP, stores its SHA-256 hash,
        invalidates previous active OTPs for the same email and purpose, and returns the raw OTP.
        """
        # Invalidate existing active OTPs for this email & purpose
        cls.objects.filter(
            email__iexact=email,
            purpose=purpose,
            is_used=False
        ).update(is_used=True)

        raw_otp = f"{secrets.randbelow(900000) + 100000}"  # 6-digit numeric string (100000 - 999999)
        otp_hash = cls.hash_otp(raw_otp)
        expires_at = timezone.now() + timedelta(minutes=validity_minutes)

        record = cls.objects.create(
            email=email.strip().lower(),
            user=user,
            otp_hash=otp_hash,
            purpose=purpose,
            expires_at=expires_at
        )
        return raw_otp, record

    def verify(self, candidate_otp: str) -> tuple[bool, str]:
        """
        Validates candidate OTP against stored hash.
        Returns (is_valid, error_message).
        """
        if self.is_used:
            return False, "This verification code has already been used."

        if timezone.now() > self.expires_at:
            return False, "Verification code has expired. Please request a new code."

        if self.attempts >= self.max_attempts:
            self.is_used = True
            self.save(update_fields=['is_used'])
            return False, "Maximum verification attempts exceeded. Please request a new code."

        self.attempts += 1
        candidate_hash = self.hash_otp(candidate_otp)

        if candidate_hash == self.otp_hash:
            self.is_used = True
            self.save(update_fields=['attempts', 'is_used'])
            return True, "Verification successful."
        else:
            self.save(update_fields=['attempts'])
            remaining = self.max_attempts - self.attempts
            return False, f"Invalid verification code. {remaining} attempt(s) remaining."


class AuditLog(models.Model):
    """
    Platform-Wide Security Audit Log.
    Records critical administrative, RBAC, pharmacy verification, and order actions.
    Never exposes passwords, tokens, or OTP values.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs'
    )
    pharmacy = models.ForeignKey(
        'pharmacies.Pharmacy',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs'
    )
    action = models.CharField(max_length=100, db_index=True)
    target_type = models.CharField(max_length=60, blank=True, default='')
    target_id = models.CharField(max_length=60, blank=True, default='')
    details = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Audit Log'
        verbose_name_plural = 'Audit Logs'

    def __str__(self):
        user_str = self.user.username if self.user else "System"
        return f"[{self.created_at.strftime('%Y-%m-%d %H:%M')}] {user_str}: {self.action} on {self.target_type}#{self.target_id}"

    @classmethod
    def log_action(cls, action: str, user=None, pharmacy=None, target_type='', target_id='', details=None, ip_address=None):
        """Helper method to safely log platform activity."""
        safe_details = details or {}
        # Explicit protection against credential leaks in audit logs
        for sensitive_key in ['password', 'token', 'otp', 'access', 'refresh', 'secret']:
            if sensitive_key in safe_details:
                safe_details[sensitive_key] = '[REDACTED]'

        return cls.objects.create(
            user=user if getattr(user, 'is_authenticated', False) else None,
            pharmacy=pharmacy,
            action=action,
            target_type=target_type,
            target_id=str(target_id),
            details=safe_details,
            ip_address=ip_address
        )

    @classmethod
    def log(cls, *args, **kwargs):
        """Convenience alias for log_action."""
        return cls.log_action(*args, **kwargs)


class PendingRegistration(models.Model):
    """
    Temporary storage for unverified customer and pharmacy owner registrations.
    Permanent User (and Pharmacy) records are created ONLY after successful email OTP verification.
    Abandoned pending registrations expire after PENDING_REGISTRATION_EXPIRY_HOURS (default: 24h).
    """
    registration_token = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    role = models.CharField(max_length=20, choices=UserRole.choices, default=UserRole.CUSTOMER)
    email = models.EmailField(db_index=True)
    first_name = models.CharField(max_length=150, blank=True, default='')
    last_name = models.CharField(max_length=150, blank=True, default='')
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, default='')
    area = models.CharField(max_length=100, blank=True, default='')
    password_hash = models.CharField(max_length=255)
    pharmacy_payload = models.JSONField(default=dict, blank=True)
    expires_at = models.DateTimeField(db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Pending Registration'
        verbose_name_plural = 'Pending Registrations'

    def __str__(self):
        return f"PendingRegistration({self.email}, {self.role}, expires={self.expires_at:%Y-%m-%d %H:%M})"

    @property
    def is_expired(self) -> bool:
        return timezone.now() > self.expires_at

    @classmethod
    def default_expiry(cls):
        hours = int(getattr(settings, 'PENDING_REGISTRATION_EXPIRY_HOURS', 24))
        return timezone.now() + timedelta(hours=hours)

    @classmethod
    def cleanup_expired(cls) -> tuple[int, int]:
        """
        Safely deletes expired PendingRegistration rows (24h+) and expired unlinked EmailOTPs.
        Never touches verified or permanent User accounts.
        """
        now = timezone.now()
        hours = int(getattr(settings, 'PENDING_REGISTRATION_EXPIRY_HOURS', 24))
        deleted_pending, _ = cls.objects.filter(expires_at__lte=now).delete()
        deleted_otps, _ = EmailOTP.objects.filter(
            created_at__lte=now - timedelta(hours=hours),
            user__isnull=True,
        ).delete()
        return deleted_pending, deleted_otps
