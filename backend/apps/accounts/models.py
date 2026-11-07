from django.db import models
from django.contrib.auth.models import AbstractUser


class UserRole(models.TextChoices):
    SUPERADMIN = 'SUPERADMIN', 'Super Admin'
    PHARMACY_OWNER = 'PHARMACY_OWNER', 'Pharmacy Owner'
    PHARMACY_EMPLOYEE = 'PHARMACY_EMPLOYEE', 'Pharmacy Employee'
    CUSTOMER = 'CUSTOMER', 'Customer'


class User(AbstractUser):
    """
    Custom User Model supporting Role-Based Access Control for DispensaryCare.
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
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    profile_picture = models.ImageField(upload_to='profiles/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-created_at']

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
