from django.db import models
from django.conf import settings
import uuid


class Order(models.Model):
    """
    Marketplace Customer Order.
    Connects a customer with an approved community pharmacy.
    Follows a phone-confirmed 7-stage lifecycle with atomic inventory synchronization.
    """
    FULFILLMENT_CHOICES = [
        ('PICKUP', 'Counter Pickup at Store'),
        ('HOME_DELIVERY', 'Cash on Delivery (COD)'),
    ]

    STATUS_CHOICES = [
        ('PENDING_PHONE_CONFIRMATION', 'Pending Phone Confirmation'),
        ('PENDING', 'Pending Confirmation'),
        ('CONFIRMED', 'Confirmed by Phone & Stock Reserved'),
        ('ACCEPTED', 'Accepted & Stock Reserved'),
        ('REJECTED', 'Rejected by Pharmacy'),
        ('PREPARING', 'Preparing / Dispensing'),
        ('READY_FOR_PICKUP', 'Ready for Pickup / Out for Delivery'),
        ('COMPLETED', 'Completed & Paid'),
        ('CANCELLED', 'Cancelled by Customer'),
    ]

    CALL_OUTCOME_CHOICES = [
        ('PENDING', 'Pending Call'),
        ('CONFIRMED', 'Confirmed: Customer agreed to order'),
        ('NO_ANSWER', 'No Answer: Customer did not pick up'),
        ('WRONG_NUMBER', 'Wrong Number: Supplied phone number invalid'),
        ('CUSTOMER_CANCELLED', 'Customer Cancelled: Customer declined on phone'),
        ('UNABLE_TO_REACH', 'Unable to Reach: Network/busy/failed contact'),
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
        max_length=40,
        choices=STATUS_CHOICES,
        default='PENDING_PHONE_CONFIRMATION',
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
    contact_phone = models.CharField(
        max_length=25, 
        blank=True, 
        default='', 
        help_text="Phone number explicitly confirmed by customer for this order."
    )
    customer_notes = models.TextField(blank=True, default='')
    rejection_reason = models.TextField(blank=True, default='')
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)

    # Phone Confirmation Audit Fields
    call_outcome = models.CharField(
        max_length=30, 
        choices=CALL_OUTCOME_CHOICES, 
        default='PENDING',
        db_index=True
    )
    call_attempts = models.PositiveIntegerField(default=0)
    call_notes = models.TextField(blank=True, default='')
    phone_confirmed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='confirmed_orders',
        help_text="Pharmacy staff member who conducted the confirmation call."
    )
    phone_confirmed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_number} ({self.status}) - {self.pharmacy.name}"

    @classmethod
    def generate_order_number(cls):
        """Generates a human-friendly unique serial e.g. DC-ORD-9482"""
        uid = uuid.uuid4().hex[:6].upper()
        return f"DC-ORD-{uid}"

    @property
    def is_phone_confirmed(self):
        return self.call_outcome == 'CONFIRMED' and self.status not in ['PENDING_PHONE_CONFIRMATION', 'PENDING']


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


class OrderStatusHistory(models.Model):
    """
    Audit Trail of order status transitions.
    Records who changed the status, old vs new, call notes, and exact timestamp.
    """
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='status_history'
    )
    status = models.CharField(max_length=50)
    notes = models.TextField(blank=True, default='')
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='order_status_changes'
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        changer = self.changed_by.username if self.changed_by else "System"
        return f"{self.order.order_number}: {self.status} by {changer} at {self.created_at}"
