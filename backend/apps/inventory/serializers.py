from rest_framework import serializers
from .models import MedicineCategory, Medicine, MedicineBatch, StockMovement


class MedicineCategorySerializer(serializers.ModelSerializer):
    medicine_count = serializers.SerializerMethodField()

    class Meta:
        model = MedicineCategory
        fields = ['id', 'name', 'description', 'medicine_count', 'created_at']

    def get_medicine_count(self, obj):
        return obj.medicines.filter(
            pharmacy__verification_status='APPROVED',
            pharmacy__is_active=True,
            is_active=True
        ).count()


class MedicineBatchSerializer(serializers.ModelSerializer):
    """Internal batch serializer for pharmacy owners and staff."""
    medicine_name = serializers.ReadOnlyField(source='medicine.name')
    generic_name = serializers.ReadOnlyField(source='medicine.generic_name')
    pharmacy_id = serializers.ReadOnlyField(source='medicine.pharmacy.id')
    pharmacy_name = serializers.ReadOnlyField(source='medicine.pharmacy.name')

    class Meta:
        model = MedicineBatch
        fields = [
            'id',
            'medicine',
            'medicine_name',
            'generic_name',
            'pharmacy_id',
            'pharmacy_name',
            'batch_number',
            'expiry_date',
            'purchase_price',
            'selling_price',
            'total_stock',
            'available_stock',
            'reserved_stock',
            'sold_stock',
            'is_active',
            'created_at',
            'updated_at',
        ]


class PublicBatchSerializer(serializers.ModelSerializer):
    """Sanitized public batch serializer (never exposes wholesale purchase prices)."""
    pharmacy_id = serializers.ReadOnlyField(source='medicine.pharmacy.id')
    pharmacy_name = serializers.ReadOnlyField(source='medicine.pharmacy.name')
    pharmacy_city = serializers.ReadOnlyField(source='medicine.pharmacy.city')
    pharmacy_area = serializers.ReadOnlyField(source='medicine.pharmacy.area')
    pharmacy_phone = serializers.ReadOnlyField(source='medicine.pharmacy.phone_number')
    pharmacy_address = serializers.ReadOnlyField(source='medicine.pharmacy.address')
    availability_status = serializers.SerializerMethodField()

    class Meta:
        model = MedicineBatch
        fields = [
            'id',
            'batch_number',
            'expiry_date',
            'selling_price',
            'available_stock',
            'availability_status',
            'pharmacy_id',
            'pharmacy_name',
            'pharmacy_city',
            'pharmacy_area',
            'pharmacy_phone',
            'pharmacy_address',
        ]

    def get_availability_status(self, obj):
        if obj.available_stock <= 0:
            return 'OUT_OF_STOCK'
        if obj.available_stock <= 5:
            return 'LIMITED_STOCK'
        return 'AVAILABLE'


class MedicineSerializer(serializers.ModelSerializer):
    """Authenticated tenant-isolated medicine serializer for pharmacy dashboard."""
    category_name = serializers.ReadOnlyField(source='category.name')
    pharmacy_name = serializers.ReadOnlyField(source='pharmacy.name')
    pharmacy_city = serializers.ReadOnlyField(source='pharmacy.city')
    pharmacy_area = serializers.ReadOnlyField(source='pharmacy.area')
    batches = MedicineBatchSerializer(many=True, read_only=True)
    total_available_stock = serializers.ReadOnlyField()

    class Meta:
        model = Medicine
        fields = [
            'id',
            'pharmacy',
            'pharmacy_name',
            'pharmacy_city',
            'pharmacy_area',
            'category',
            'category_name',
            'name',
            'generic_name',
            'brand',
            'strength',
            'form',
            'description',
            'min_stock_alert',
            'is_prescription_required',
            'is_active',
            'total_available_stock',
            'batches',
            'created_at',
            'updated_at',
        ]


class PublicMedicineSerializer(serializers.ModelSerializer):
    """
    Public Guest Marketplace Serializer.
    Enables unauthenticated guests to search, compare prices, and check stock availability.
    Protects private internal accounting records.
    """
    category_name = serializers.ReadOnlyField(source='category.name')
    pharmacy_id = serializers.ReadOnlyField(source='pharmacy.id')
    pharmacy_name = serializers.ReadOnlyField(source='pharmacy.name')
    pharmacy_city = serializers.ReadOnlyField(source='pharmacy.city')
    pharmacy_area = serializers.ReadOnlyField(source='pharmacy.area')
    pharmacy_address = serializers.ReadOnlyField(source='pharmacy.address')
    pharmacy_phone = serializers.ReadOnlyField(source='pharmacy.phone_number')
    pharmacy_license = serializers.ReadOnlyField(source='pharmacy.license_number')
    
    batches = PublicBatchSerializer(many=True, read_only=True)
    total_available_stock = serializers.SerializerMethodField()
    availability_status = serializers.SerializerMethodField()
    min_price = serializers.SerializerMethodField()
    max_price = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = Medicine
        fields = [
            'id',
            'name',
            'generic_name',
            'brand',
            'strength',
            'form',
            'description',
            'is_prescription_required',
            'category',
            'category_name',
            'pharmacy_id',
            'pharmacy_name',
            'pharmacy_city',
            'pharmacy_area',
            'pharmacy_address',
            'pharmacy_phone',
            'pharmacy_license',
            'total_available_stock',
            'availability_status',
            'min_price',
            'max_price',
            'distance_km',
            'batches',
        ]

    def get_distance_km(self, obj):
        return getattr(obj, 'distance_km', None)

    def _active_batches(self, obj):
        from django.utils import timezone
        today = timezone.localdate()
        return [b for b in obj.batches.all() if b.is_active and b.available_stock > 0 and b.expiry_date >= today]

    def get_total_available_stock(self, obj):
        return sum(b.available_stock for b in self._active_batches(obj))

    def get_availability_status(self, obj):
        avail = self.get_total_available_stock(obj)
        if avail <= 0:
            return 'OUT_OF_STOCK'
        if avail <= 5:
            return 'LIMITED_STOCK'
        return 'AVAILABLE'

    def get_min_price(self, obj):
        active_batches = self._active_batches(obj)
        if active_batches:
            return float(min(b.selling_price for b in active_batches))
        return None

    def get_max_price(self, obj):
        active_batches = self._active_batches(obj)
        if active_batches:
            return float(max(b.selling_price for b in active_batches))
        return None


class StockMovementSerializer(serializers.ModelSerializer):
    batch_number = serializers.ReadOnlyField(source='batch.batch_number')
    medicine_name = serializers.ReadOnlyField(source='batch.medicine.name')
    performed_by_name = serializers.ReadOnlyField(source='performed_by.username')

    class Meta:
        model = StockMovement
        fields = [
            'id',
            'pharmacy',
            'batch',
            'batch_number',
            'medicine_name',
            'movement_type',
            'quantity',
            'balance_after',
            'reference_id',
            'notes',
            'performed_by',
            'performed_by_name',
            'created_at',
        ]
