from django.db import models
from django.conf import settings
import uuid


class Order(models.Model):
    """
    Marketplace Customer Order.
    Connects a customer with an approved community pharmacy.
    Follows a 7-stage lifecycle with atomic inventory synchronization.
    """
    FULFILLMENT_CHOICES = [
        ('PICKUP', 'Counter Pickup at Store'),
        ('HOME_DELIVERY', 'Cash on Delivery (COD)'),
    ]

    STATUS_CHOICES = [
        ('PENDING', 'Pending Pharmacy Confirmation'),
        ('ACCEPTED', 'Accepted & Stock Reserved'),
        ('REJECTED', 'Rejected by Pharmacy'),
        ('PREPARING', 'Preparing / Packed'),
        ('READY_FOR_PICKUP', 'Ready for Pickup / Out for Delivery'),
        ('COMPLETED', 'Completed & Paid'),
        ('CANCELLED', 'Cancelled by Customer'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('CASH_ON_HANDOVER', 'Cash on Handover (Pickup / COD)'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('UNPAID', 'Unpaid'),
        ('PAID', 'Paid in Cash'),
    ]

    order_number = models.CharField(max_length=50, unique=True, db_index=True)
    pharmacy = models.ForeignKey(
        'pharmacies.Pharmacy',
        on_delete=models.CASCADE,
        related_name='orders',
        db_index=True
    )
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='orders',
        db_index=True
    )
    fulfillment_type = models.CharField(
        max_length=20,
        choices=FULFILLMENT_CHOICES,
        default='PICKUP'
    )
    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default='PENDING',
        db_index=True
    )
    payment_method = models.CharField(
        max_length=30,
        choices=PAYMENT_METHOD_CHOICES,
        default='CASH_ON_HANDOVER'
    )
    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS_CHOICES,
        default='UNPAID'
    )
    delivery_address = models.TextField(blank=True, default='')
    delivery_city = models.CharField(max_length=100, blank=True, default='')
    contact_phone = models.CharField(max_length=25, blank=True, default='')
    customer_notes = models.TextField(blank=True, default='')
    rejection_reason = models.TextField(blank=True, default='')
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_number} ({self.status}) - {self.pharmacy.name}"

    @classmethod
    def generate_order_number(cls):
        """Generates a human-friendly unique serial e.g. DC-2026-9482"""
        uid = uuid.uuid4().hex[:6].upper()
        return f"DC-ORD-{uid}"


class OrderItem(models.Model):
    """
    Individual line item in a customer order.
    Directly references the fulfilling MedicineBatch for stock tracking.
    """
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='items'
    )
    batch = models.ForeignKey(
        'inventory.MedicineBatch',
        on_delete=models.PROTECT,
        related_name='order_items'
    )
    medicine_name = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"{self.medicine_name} x {self.quantity} (@ PKR {self.unit_price})"
