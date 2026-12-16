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
    area = models.CharField(max_length=100, blank=True, default='', db_index=True, help_text="Market / locality / hospital vicinity.")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True, db_index=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True, db_index=True)
    opening_time = models.TimeField(default='08:00:00')
    closing_time = models.TimeField(default='23:00:00')
    is_manually_open = models.BooleanField(null=True, blank=True, help_text="Null=follow schedule, True=Force Open, False=Force Closed")
    manual_reopen_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    default_show_price_online = models.BooleanField(default=True)
    allow_bill_discounts = models.BooleanField(default=True)
    bill_prefix = models.CharField(max_length=20, default='BILL')
    invoice_header = models.TextField(blank=True, default='')
    receipt_footer = models.TextField(blank=True, default='Thank you for choosing our pharmacy!')
    delivery_enabled = models.BooleanField(default=True)
    delivery_fee_type = models.CharField(max_length=20, default='FREE')
    delivery_fixed_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    delivery_per_km_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    delivery_free_above = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    delivery_min_order = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    delivery_areas_json = models.JSONField(default=list, blank=True)
    delivery_estimated_time = models.CharField(max_length=60, blank=True, default='30-45 mins')
    delivery_instructions = models.TextField(blank=True, default='')
    is_suspended = models.BooleanField(default=False, help_text="Platform-level suspension by Super Admin.")
    suspension_reason = models.TextField(blank=True, default='')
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
        return self.verification_status == PharmacyStatus.APPROVED and not self.is_suspended

    @property
    def is_currently_open(self):
        from django.utils import timezone
        if self.manual_reopen_at and timezone.now() >= self.manual_reopen_at:
            self.is_manually_open = None
            self.manual_reopen_at = None
            self.save(update_fields=['is_manually_open', 'manual_reopen_at'])
        if self.is_manually_open is not None:
            return bool(self.is_manually_open)
        now_time = timezone.localtime().time()
        if self.opening_time <= self.closing_time:
            return self.opening_time <= now_time <= self.closing_time
        return now_time >= self.opening_time or now_time <= self.closing_time


class PharmacyRole(models.Model):
    """
    Role & Permission Definition for a Pharmacy Subaccount.
    Can be a system-wide predefined template (pharmacy=null) or a custom role defined by a Pharmacy Admin.
    """
    ROLE_CHOICES = [
        ('PHARMACY_ADMIN', 'Pharmacy Admin (Full Control)'),
        ('MANAGER', 'Manager (Operations & Staff)'),
        ('PHARMACIST', 'Pharmacist (Inventory & Orders)'),
        ('CASHIER', 'Cashier / POS Operator'),
        ('INVENTORY_MANAGER', 'Inventory Manager (Batches & FEFO)'),
        ('ORDER_HANDLER', 'Order Handler (Call Confirmation & Dispatch)'),
        ('CUSTOM', 'Custom Role'),
    ]

    pharmacy = models.ForeignKey(
        Pharmacy,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='custom_roles',
        help_text="Null for system predefined role templates; set for pharmacy-specific custom roles."
    )
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=50, default='CUSTOM')
    description = models.TextField(blank=True, default='')

    # Grouped Granular Permissions
    can_view_dashboard = models.BooleanField(default=True)
    can_manage_inventory = models.BooleanField(default=True)
    can_inward_stock = models.BooleanField(default=True)
    can_outward_stock = models.BooleanField(default=False)
    can_process_sales = models.BooleanField(default=True)
    can_apply_discounts = models.BooleanField(default=False)
    can_view_reports = models.BooleanField(default=False)
    can_manage_orders = models.BooleanField(default=True)
    can_confirm_phone_orders = models.BooleanField(default=True)
    can_manage_employees = models.BooleanField(default=False)
    can_manage_settings = models.BooleanField(default=False)
    can_process_returns = models.BooleanField(default=False)
    can_approve_restock = models.BooleanField(default=False)
    can_export_reports = models.BooleanField(default=False)
    can_delete_records = models.BooleanField(default=False)
    can_manage_suppliers = models.BooleanField(default=False)
    can_manage_purchases = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Pharmacy Role'
        verbose_name_plural = 'Pharmacy Roles'

    def __str__(self):
        pharmacy_str = self.pharmacy.name if self.pharmacy else "System Template"
        return f"{self.name} [{self.code}] ({pharmacy_str})"


class PharmacyEmployee(models.Model):
    """
    Staff member employed by a specific pharmacy with assigned role and granular permissions.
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
    role = models.ForeignKey(
        PharmacyRole,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_employees'
    )
    role_name = models.CharField(max_length=60, default='Pharmacist')

    # Granular Permission Overrides / Defaults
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
    can_confirm_phone_orders = models.BooleanField(
        default=True,
        help_text="Permission to place confirmation calls and record call outcomes."
    )
    can_change_password = models.BooleanField(
        default=True,
        help_text="Whether the staff member is allowed to change their own password."
    )
    must_change_password = models.BooleanField(
        default=False,
        help_text="Whether the staff member must set a new password upon next login."
    )
    account_status = models.CharField(
        max_length=30,
        choices=[
            ('ACTIVE', 'Active'),
            ('DEACTIVATED', 'Deactivated'),
            ('PASSWORD_CHANGE_REQUIRED', 'Password Change Required'),
            ('DELETED', 'Deleted / Archived'),
        ],
        default='ACTIVE',
        db_index=True
    )
    deleted_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Pharmacy Employee'
        verbose_name_plural = 'Pharmacy Employees'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} ({self.role_name}) @ {self.pharmacy.name}"

    def has_perm(self, perm_name: str) -> bool:
        """Checks if employee has permission either directly or through assigned role."""
        if not self.is_active or not self.user.is_active:
            return False
        # Direct check
        if getattr(self, perm_name, False):
            return True
        # Role check
        if self.role and getattr(self.role, perm_name, False):
            return True
        return False
