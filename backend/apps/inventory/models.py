from django.db import models
from django.conf import settings


class MedicineCategory(models.Model):
    """
    Therapeutic classification of medicines.
    Can be system-wide (pharmacy=null) or custom-defined by a specific pharmacy.
    """
    pharmacy = models.ForeignKey(
        'pharmacies.Pharmacy',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='categories'
    )
    name = models.CharField(max_length=100, db_index=True)
    description = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Medicine Categories'
        ordering = ['name']

    def __str__(self):
        return self.name


class Medicine(models.Model):
    """
    Medicine Master Record / SKU.
    Tenant-isolated: owned strictly by a specific Pharmacy.
    """
    FORM_CHOICES = [
        ('TABLET', 'Tablet'),
        ('CAPSULE', 'Capsule'),
        ('SYRUP', 'Syrup'),
        ('INJECTION', 'Injection'),
        ('OINTMENT', 'Ointment'),
        ('DROPS', 'Drops'),
        ('INHALER', 'Inhaler'),
        ('OTHER', 'Other'),
    ]

    pharmacy = models.ForeignKey(
        'pharmacies.Pharmacy',
        on_delete=models.CASCADE,
        related_name='medicines',
        db_index=True
    )
    category = models.ForeignKey(
        MedicineCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='medicines'
    )
    name = models.CharField(max_length=255, db_index=True, help_text="Brand Trade Name, e.g. Panadol Extra")
    generic_name = models.CharField(max_length=255, db_index=True, help_text="Generic Salt, e.g. Paracetamol + Caffeine")
    brand = models.CharField(max_length=150, blank=True, default='', help_text="Pharmaceutical Manufacturer, e.g. GSK")
    barcode = models.CharField(max_length=100, blank=True, default='', db_index=True)
    strength = models.CharField(max_length=100, blank=True, default='', help_text="e.g. 500mg, 625mg, 120ml")
    strength_value = models.DecimalField(max_digits=10, decimal_places=3, null=True, blank=True)
    strength_unit = models.CharField(max_length=30, blank=True, default='', help_text="e.g. mg, mcg, g, ml, L, IU, %, mmol")
    form = models.CharField(max_length=50, choices=FORM_CHOICES, default='TABLET')
    stock_unit = models.CharField(max_length=50, default='Unit', help_text="Base stock unit, e.g. Tablet, Bottle, ml")
    sale_unit_single = models.CharField(max_length=50, default='Unit', help_text="1x1 single sale unit")
    sale_unit_pack = models.CharField(max_length=50, blank=True, default='', help_text="1xN pack sale unit, e.g. Strip, Box")
    pack_size = models.PositiveIntegerField(default=1, help_text="Number of single units per pack")
    price_single = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Optional 1x1 selling price")
    price_pack = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Optional 1xN pack selling price")
    show_price_online = models.BooleanField(default=True, help_text="Show selling price to online customers")
    show_price_single_online = models.BooleanField(default=True, help_text="Show 1x1 price to online customers")
    show_price_pack_online = models.BooleanField(default=True, help_text="Show 1xN price to online customers")
    description = models.TextField(blank=True, default='')
    min_stock_alert = models.PositiveIntegerField(default=10, help_text="Threshold triggering Low Stock warnings")
    is_prescription_required = models.BooleanField(default=False, help_text="Requires valid doctor prescription")
    is_active = models.BooleanField(default=True, help_text="Visible for counter POS and marketplace search")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        indexes = [
            models.Index(fields=['pharmacy', 'is_active', 'name']),
            models.Index(fields=['generic_name']),
        ]

    def __str__(self):
        return f"{self.name} ({self.strength}) - {self.pharmacy.name}"

    @property
    def total_available_stock(self):
        """Calculates live available stock across all active batches using prefetched cache when available."""
        return sum(batch.available_stock for batch in self.batches.all() if batch.is_active)


class MedicineBatch(models.Model):
    """
    Physical Inventory Batch / Lot.
    Enforces FEFO (First-Expiry-First-Out) and Atomic 4-State Concurrency:
    Total Stock = Available Stock + Reserved Stock + Sold Stock.
    """
    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE,
        related_name='batches',
        db_index=True
    )
    batch_number = models.CharField(max_length=100, db_index=True)
    expiry_date = models.DateField(db_index=True)
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Unit procurement cost from distributor")
    selling_price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Retail selling price per unit")
    
    # 4-State Inventory Concurrency Attributes
    total_stock = models.IntegerField(default=0, help_text="Cumulative units received")
    available_stock = models.IntegerField(default=0, help_text="Units available for counter sale or new online orders")
    reserved_stock = models.IntegerField(default=0, help_text="Units locked in pending or accepted online orders")
    sold_stock = models.IntegerField(default=0, help_text="Units finalized and dispatched/handed over")
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['expiry_date', 'id']  # FEFO priority
        unique_together = ('medicine', 'batch_number')

    def __str__(self):
        return f"{self.medicine.name} [Batch: {self.batch_number}, Exp: {self.expiry_date}] - Avail: {self.available_stock}"


class StockMovement(models.Model):
    """
    Immutable Audit Log of all inventory changes.
    Tracks every batch inflow, reservation, release, counter sale, return, and adjustment.
    """
    MOVEMENT_CHOICES = [
        ('PURCHASE_INWARD', 'Purchase Inward'),
        ('COUNTER_SALE', 'Counter POS Sale'),
        ('ORDER_RESERVED', 'Online Order Reserved'),
        ('ORDER_RELEASED', 'Online Order Released/Cancelled'),
        ('ORDER_COMPLETED', 'Online Order Completed/Sold'),
        ('ADJUSTMENT_DAMAGE', 'Damaged Stock Outward'),
        ('ADJUSTMENT_EXPIRED', 'Expired Stock Outward'),
        ('RETURN', 'Customer Return Inward'),
    ]

    pharmacy = models.ForeignKey(
        'pharmacies.Pharmacy',
        on_delete=models.CASCADE,
        related_name='stock_movements',
        db_index=True
    )
    batch = models.ForeignKey(
        MedicineBatch,
        on_delete=models.CASCADE,
        related_name='stock_movements',
        db_index=True
    )
    movement_type = models.CharField(max_length=30, choices=MOVEMENT_CHOICES, db_index=True)
    quantity = models.IntegerField(help_text="Positive for inward/released, negative for outward/reserved/sold")
    balance_after = models.IntegerField(help_text="Available stock level after this movement")
    reference_id = models.CharField(max_length=100, blank=True, default='', help_text="Order Number, Invoice Number, or Adjustment ID")
    notes = models.TextField(blank=True, default='')
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='performed_stock_movements'
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.pharmacy.name}: {self.movement_type} ({self.quantity}) on {self.batch.batch_number}"
