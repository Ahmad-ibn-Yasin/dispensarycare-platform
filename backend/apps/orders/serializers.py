from rest_framework import serializers
from .models import Order, OrderItem
from inventory.models import MedicineBatch


class OrderItemSerializer(serializers.ModelSerializer):
    batch_number = serializers.ReadOnlyField(source='batch.batch_number')
    expiry_date = serializers.ReadOnlyField(source='batch.expiry_date')

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'batch',
            'batch_number',
            'expiry_date',
            'medicine_name',
            'quantity',
            'unit_price',
            'subtotal',
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    pharmacy_name = serializers.ReadOnlyField(source='pharmacy.name')
    pharmacy_phone = serializers.ReadOnlyField(source='pharmacy.phone_number')
    pharmacy_address = serializers.ReadOnlyField(source='pharmacy.address')
    pharmacy_city = serializers.ReadOnlyField(source='pharmacy.city')
    customer_name = serializers.ReadOnlyField(source='customer.get_full_name')
    customer_username = serializers.ReadOnlyField(source='customer.username')

    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'pharmacy',
            'pharmacy_name',
            'pharmacy_phone',
            'pharmacy_address',
            'pharmacy_city',
            'customer',
            'customer_name',
            'customer_username',
            'fulfillment_type',
            'status',
            'payment_method',
            'payment_status',
            'delivery_address',
            'delivery_city',
            'contact_phone',
            'customer_notes',
            'rejection_reason',
            'total_amount',
            'items',
            'created_at',
            'updated_at',
        ]


class OrderItemInputSerializer(serializers.Serializer):
    batch_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    pharmacy_id = serializers.IntegerField()
    fulfillment_type = serializers.ChoiceField(choices=['PICKUP', 'HOME_DELIVERY'], default='PICKUP')
    delivery_address = serializers.CharField(required=False, allow_blank=True, default='')
    delivery_city = serializers.CharField(required=False, allow_blank=True, default='')
    contact_phone = serializers.CharField(required=False, allow_blank=True, default='')
    customer_notes = serializers.CharField(required=False, allow_blank=True, default='')
    items = OrderItemInputSerializer(many=True)

    def validate(self, data):
        items = data.get('items', [])
        if not items:
            raise serializers.ValidationError("Order must contain at least one item.")
        return data
