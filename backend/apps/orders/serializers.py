from rest_framework import serializers
from .models import Order, OrderItem, OrderStatusHistory
from inventory.models import MedicineBatch


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_username = serializers.CharField(source='changed_by.username', read_only=True)

    class Meta:
        model = OrderStatusHistory
        fields = ['id', 'status', 'notes', 'changed_by_username', 'created_at']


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
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    pharmacy_name = serializers.ReadOnlyField(source='pharmacy.name')
    pharmacy_phone = serializers.ReadOnlyField(source='pharmacy.phone_number')
    pharmacy_address = serializers.ReadOnlyField(source='pharmacy.address')
    pharmacy_city = serializers.ReadOnlyField(source='pharmacy.city')
    pharmacy_area = serializers.ReadOnlyField(source='pharmacy.area')
    customer_name = serializers.ReadOnlyField(source='customer.get_full_name')
    customer_username = serializers.ReadOnlyField(source='customer.username')
    phone_confirmed_by_username = serializers.CharField(source='phone_confirmed_by.username', read_only=True)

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
            'pharmacy_area',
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
            'call_outcome',
            'call_attempts',
            'call_notes',
            'phone_confirmed_by_username',
            'phone_confirmed_at',
            'items',
            'status_history',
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
    contact_phone = serializers.CharField(required=True, min_length=7, max_length=25, help_text="Confirmed phone number for pharmacy verification call.")
    customer_notes = serializers.CharField(required=False, allow_blank=True, default='')
    items = OrderItemInputSerializer(many=True)

    def validate_contact_phone(self, value):
        clean_phone = value.strip()
        if len(clean_phone) < 7:
            raise serializers.ValidationError("Please provide a valid, reachable phone number for order confirmation.")
        return clean_phone

    def validate(self, data):
        items = data.get('items', [])
        if not items:
            raise serializers.ValidationError("Order must contain at least one medicine item.")
        if data.get('fulfillment_type') == 'HOME_DELIVERY' and not data.get('delivery_address', '').strip():
            raise serializers.ValidationError({"delivery_address": "Street address is required for Home Delivery orders."})
        return data


class RecordCallOutcomeSerializer(serializers.Serializer):
    """Payload for pharmacy staff to record confirmation call outcome."""
    call_outcome = serializers.ChoiceField(choices=[
        ('CONFIRMED', 'Customer confirmed order'),
        ('NO_ANSWER', 'No answer / busy signal'),
        ('WRONG_NUMBER', 'Wrong or unreachable number'),
        ('CUSTOMER_CANCELLED', 'Customer cancelled order on call'),
        ('UNABLE_TO_REACH', 'Network or device contact failure'),
    ])
    call_notes = serializers.CharField(required=False, allow_blank=True, default='')
