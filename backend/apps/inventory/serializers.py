from rest_framework import serializers
from .models import MedicineCategory, Medicine, MedicineBatch, StockMovement


class MedicineCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = MedicineCategory
        fields = ['id', 'name', 'description', 'created_at']


class MedicineBatchSerializer(serializers.ModelSerializer):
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


class MedicineSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    pharmacy_name = serializers.ReadOnlyField(source='pharmacy.name')
    pharmacy_city = serializers.ReadOnlyField(source='pharmacy.city')
    batches = MedicineBatchSerializer(many=True, read_only=True)
    total_available_stock = serializers.ReadOnlyField()

    class Meta:
        model = Medicine
        fields = [
            'id',
            'pharmacy',
            'pharmacy_name',
            'pharmacy_city',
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
