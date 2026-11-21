from rest_framework import serializers
from .models import SubscriptionPlan, PharmacySubscription


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    """Serializer for subscription plan tiers."""
    class Meta:
        model = SubscriptionPlan
        fields = [
            'id', 'name', 'code', 'description', 'price_pkr', 'billing_cycle',
            'max_employees', 'has_pos', 'has_advanced_inventory', 'has_reports',
            'has_marketplace_priority', 'is_active', 'created_at'
        ]


class PharmacySubscriptionSerializer(serializers.ModelSerializer):
    """Serializer for a pharmacy's active subscription."""
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    plan_code = serializers.CharField(source='plan.code', read_only=True)
    max_employees = serializers.IntegerField(source='plan.max_employees', read_only=True)
    has_pos = serializers.BooleanField(source='plan.has_pos', read_only=True)
    has_advanced_inventory = serializers.BooleanField(source='plan.has_advanced_inventory', read_only=True)
    has_reports = serializers.BooleanField(source='plan.has_reports', read_only=True)
    is_valid = serializers.BooleanField(read_only=True)

    class Meta:
        model = PharmacySubscription
        fields = [
            'id', 'pharmacy', 'plan', 'plan_name', 'plan_code', 'status',
            'start_date', 'end_date', 'grace_period_days', 'auto_renew',
            'max_employees', 'has_pos', 'has_advanced_inventory', 'has_reports',
            'is_valid', 'created_at'
        ]
        read_only_fields = ['id', 'created_at', 'is_valid']
