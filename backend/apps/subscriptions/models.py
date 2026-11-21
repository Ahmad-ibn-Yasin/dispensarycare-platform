from django.db import models
from django.utils import timezone


class SubscriptionPlan(models.Model):
    """
    SaaS Subscription Tier defining feature access and operational quotas for pharmacies.
    Configured and maintained by the Super Admin.
    """
    BILLING_CYCLE_CHOICES = [
        ('MONTHLY', 'Monthly'),
        ('QUARTERLY', 'Quarterly'),
        ('YEARLY', 'Yearly'),
        ('LIFETIME', 'Lifetime'),
    ]

    name = models.CharField(max_length=100, db_index=True)
    code = models.CharField(max_length=50, unique=True, db_index=True)
    description = models.TextField(blank=True, default='')
    price_pkr = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    billing_cycle = models.CharField(max_length=20, choices=BILLING_CYCLE_CHOICES, default='MONTHLY')
    
    # Feature Entitlements & Plan Limits
    max_employees = models.PositiveIntegerField(default=5, help_text="Maximum allowed staff accounts.")
    has_pos = models.BooleanField(default=True, help_text="Access to Counter POS & Billing terminal.")
    has_advanced_inventory = models.BooleanField(default=True, help_text="FEFO batch tracking, stock in/out, and expiry alerts.")
    has_reports = models.BooleanField(default=True, help_text="Access to P&L reports, sales metrics, and expenses.")
    has_marketplace_priority = models.BooleanField(default=False, help_text="Priority badge on public marketplace.")
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['price_pkr']
        verbose_name = 'Subscription Plan'
        verbose_name_plural = 'Subscription Plans'

    def __str__(self):
        return f"{self.name} (PKR {self.price_pkr} / {self.billing_cycle})"


class PharmacySubscription(models.Model):
    """
    Active or historical subscription assigned to a registered pharmacy.
    """
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('TRIAL', 'Trial Period'),
        ('EXPIRED', 'Expired'),
        ('SUSPENDED', 'Suspended'),
        ('CANCELLED', 'Cancelled'),
    ]

    pharmacy = models.OneToOneField(
        'pharmacies.Pharmacy',
        on_delete=models.CASCADE,
        related_name='subscription'
    )
    plan = models.ForeignKey(
        SubscriptionPlan,
        on_delete=models.PROTECT,
        related_name='subscriptions'
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE', db_index=True)
    start_date = models.DateField(default=timezone.now)
    end_date = models.DateField(null=True, blank=True)
    grace_period_days = models.PositiveIntegerField(default=7, help_text="Days after expiry before access is restricted.")
    auto_renew = models.BooleanField(default=True)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Pharmacy Subscription'
        verbose_name_plural = 'Pharmacy Subscriptions'

    def __str__(self):
        return f"{self.pharmacy.name} -> {self.plan.name} ({self.status})"

    @property
    def is_valid(self):
        """Returns True if subscription is ACTIVE or TRIAL and not past grace period."""
        if self.status in ['ACTIVE', 'TRIAL']:
            if not self.end_date:
                return True
            today = timezone.now().date()
            if today <= self.end_date:
                return True
            # Check grace period
            grace_cutoff = self.end_date + timezone.timedelta(days=self.grace_period_days)
            return today <= grace_cutoff
        return False
