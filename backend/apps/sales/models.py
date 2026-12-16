from django.db import models
from django.conf import settings


class Bill(models.Model):
    """
    Permanent sequential counter POS bill.
    Finalized bills are never silently overwritten or deleted.
    """
    PAYMENT_METHODS = [
        ('CASH', 'Cash'),
        ('JAZZCASH', 'JazzCash'),
        ('EASYPAISA', 'Easypaisa'),
        ('BANK_TRANSFER', 'Bank Transfer'),
    ]

    STATUS_CHOICES = [
        ('FINALIZED', 'Finalized'),
        ('PARTIALLY_RETURNED', 'Partially Returned'),
        ('FULLY_RETURNED', 'Fully Returned'),
        ('CANCELLED', 'Cancelled'),
    ]

    pharmacy = models.ForeignKey('pharmacies.Pharmacy', on_delete=models.CASCADE, related_name='bills', db_index=True)
    bill_number = models.CharField(max_length=40, db_index=True)
    customer_name = models.CharField(max_length=150, blank=True, default='')
    customer_phone = models.CharField(max_length=30, blank=True, default='')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS, default='CASH')
    payment_reference = models.CharField(max_length=120, blank=True, default='')
    discount_type = models.CharField(max_length=10, default='FIXED')
    discount_value = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    cash_received = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    account_received = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_received = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    change_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='FINALIZED')
    cancel_reason = models.CharField(max_length=255, blank=True, default='')
    cancelled_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='created_bills')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at', '-id']
        unique_together = ('pharmacy', 'bill_number')

    def __str__(self):
        return f"{self.bill_number} - {self.pharmacy.name} (Rs. {self.total_amount})"


class BillItem(models.Model):
    bill = models.ForeignKey(Bill, on_delete=models.CASCADE, related_name='items')
    medicine = models.ForeignKey('inventory.Medicine', on_delete=models.PROTECT, related_name='bill_items')
    batch = models.ForeignKey('inventory.MedicineBatch', on_delete=models.SET_NULL, null=True, blank=True, related_name='bill_items')
    medicine_name = models.CharField(max_length=255)
    batch_number = models.CharField(max_length=100, blank=True, default='')
    sale_unit = models.CharField(max_length=50, default='Unit')
    quantity = models.PositiveIntegerField()
    unit_deduction = models.PositiveIntegerField(help_text="Base stock units deducted from batch")
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    purchase_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    line_total = models.DecimalField(max_digits=12, decimal_places=2)
    returned_quantity = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.medicine_name} x{self.quantity} ({self.bill.bill_number})"


class BillReturn(models.Model):
    """
    Separate return transaction linked to its original bill.
    Restocking only happens after inspection & eligibility approval.
    """
    CONDITION_CHOICES = [
        ('GOOD', 'Good / Sealed'),
        ('OPENED', 'Opened'),
        ('DAMAGED', 'Damaged'),
        ('EXPIRED', 'Expired'),
    ]

    INSPECTION_CHOICES = [
        ('PENDING', 'Pending Inspection'),
        ('APPROVED_RESTOCK', 'Approved & Restocked'),
        ('QUARANTINED', 'Quarantined'),
        ('DISPOSED', 'Disposed'),
    ]

    pharmacy = models.ForeignKey('pharmacies.Pharmacy', on_delete=models.CASCADE, related_name='bill_returns', db_index=True)
    original_bill = models.ForeignKey(Bill, on_delete=models.PROTECT, related_name='returns')
    return_number = models.CharField(max_length=40, db_index=True)
    reason = models.CharField(max_length=255)
    condition = models.CharField(max_length=20, choices=CONDITION_CHOICES, default='GOOD')
    inspection_status = models.CharField(max_length=25, choices=INSPECTION_CHOICES, default='PENDING')
    refund_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='created_returns')
    inspected_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='inspected_returns')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    inspected_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at', '-id']
        unique_together = ('pharmacy', 'return_number')

    def __str__(self):
        return f"{self.return_number} (Bill {self.original_bill.bill_number})"


class BillReturnItem(models.Model):
    bill_return = models.ForeignKey(BillReturn, on_delete=models.CASCADE, related_name='items')
    bill_item = models.ForeignKey(BillItem, on_delete=models.PROTECT, related_name='return_items')
    quantity = models.PositiveIntegerField()
    refund_amount = models.DecimalField(max_digits=12, decimal_places=2)
    restocked = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.bill_item.medicine_name} x{self.quantity} ({self.bill_return.return_number})"


class PrintQueueItem(models.Model):
    """Database-backed print queue synchronized across devices and pharmacy staff."""
    STATUS_CHOICES = [
        ('QUEUED', 'Queued'),
        ('PRINTED', 'Printed'),
    ]
    pharmacy = models.ForeignKey('pharmacies.Pharmacy', on_delete=models.CASCADE, related_name='print_queue', db_index=True)
    bill = models.OneToOneField(Bill, on_delete=models.CASCADE, related_name='print_queue_entry')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='QUEUED')
    added_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    added_at = models.DateTimeField(auto_now_add=True)
    printed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-added_at', '-id']

    def __str__(self):
        return f"Queue: {self.bill.bill_number} ({self.status})"


class LedgerEntry(models.Model):
    """Independent Cash and Account financial ledgers."""
    CHANNEL_CHOICES = [('CASH', 'Cash'), ('ACCOUNT', 'Account')]
    TYPE_CHOICES = [('ADDITION', 'Addition'), ('SUBTRACTION', 'Subtraction')]

    pharmacy = models.ForeignKey('pharmacies.Pharmacy', on_delete=models.CASCADE, related_name='ledger_entries', db_index=True)
    channel = models.CharField(max_length=10, choices=CHANNEL_CHOICES, db_index=True)
    entry_type = models.CharField(max_length=15, choices=TYPE_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.CharField(max_length=255)
    bill = models.ForeignKey(Bill, on_delete=models.SET_NULL, null=True, blank=True, related_name='ledger_entries')
    bill_return = models.ForeignKey(BillReturn, on_delete=models.SET_NULL, null=True, blank=True, related_name='ledger_entries')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at', '-id']


class DailyClosing(models.Model):
    """Daily cash and account closing record."""
    pharmacy = models.ForeignKey('pharmacies.Pharmacy', on_delete=models.CASCADE, related_name='daily_closings', db_index=True)
    closing_date = models.DateField(db_index=True)
    opening_cash = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    cash_additions = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    cash_subtractions = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    expected_cash = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    actual_cash = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    cash_difference = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    account_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.TextField(blank=True, default='')
    closed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-closing_date', '-id']
