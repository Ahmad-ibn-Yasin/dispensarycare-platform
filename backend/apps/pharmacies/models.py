from django.db import models
from django.conf import settings


class PharmacyStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending Verification'
    APPROVED = 'APPROVED', 'Approved'
    REJECTED = 'REJECTED', 'Rejected'


class Pharmacy(models.Model):
    """
    Independent retail pharmacy entity registered on DispensaryCare.
    """
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_pharmacy',
        help_text="Pharmacy Owner account."
    )
    name = models.CharField(max_length=255, db_index=True)
    license_number = models.CharField(
        max_length=100, 
        unique=True, 
        db_index=True,
        help_text="Government Drug Regulatory Authority License Number."
    )
    license_document = models.FileField(
        upload_to='licenses/', 
        null=True, 
        blank=True,
        help_text="Uploaded official Drug License document (PDF/Image)."
    )
    verification_status = models.CharField(
        max_length=20,
        choices=PharmacyStatus.choices,
        default=PharmacyStatus.PENDING,
        db_index=True
    )
    rejection_reason = models.TextField(blank=True, null=True)
    phone_number = models.CharField(max_length=20)
    email = models.EmailField(blank=True, null=True)
    address = models.TextField()
    city = models.CharField(max_length=100, db_index=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True, db_index=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True, db_index=True)
    opening_time = models.TimeField(default='08:00:00')
    closing_time = models.TimeField(default='23:00:00')
    is_active = models.BooleanField(default=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_pharmacies'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Pharmacy'
        verbose_name_plural = 'Pharmacies'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.city}) - [{self.verification_status}]"

    @property
    def is_verified(self):
        return self.verification_status == PharmacyStatus.APPROVED


class PharmacyEmployee(models.Model):
    """
    Staff member employed by a specific pharmacy with granular permissions.
    """
    pharmacy = models.ForeignKey(
        Pharmacy,
        on_delete=models.CASCADE,
        related_name='employees'
    )
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='employee_profile'
    )
    can_manage_inventory = models.BooleanField(
        default=True,
        help_text="Permission to add, update, and manage medicines, batches, and stock."
    )
    can_process_sales = models.BooleanField(
        default=True,
        help_text="Permission to bill counter sales and manage sales returns."
    )
    can_view_reports = models.BooleanField(
        default=False,
        help_text="Permission to view financial reports, profit & loss, and expenses."
    )
    can_manage_orders = models.BooleanField(
        default=True,
        help_text="Permission to accept, prepare, and fulfill marketplace orders."
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Pharmacy Employee'
        verbose_name_plural = 'Pharmacy Employees'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} @ {self.pharmacy.name}"
