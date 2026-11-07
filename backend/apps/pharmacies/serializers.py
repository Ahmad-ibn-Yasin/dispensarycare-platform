from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from accounts.models import UserRole
from .models import Pharmacy, PharmacyStatus, PharmacyEmployee

User = get_user_model()


class PharmacyDetailSerializer(serializers.ModelSerializer):
    """
    Detailed pharmacy profile serializer for owners and platform administrators.
    """
    owner_username = serializers.ReadOnlyField(source='owner.username')
    owner_email = serializers.ReadOnlyField(source='owner.email')
    verified_by_username = serializers.ReadOnlyField(source='verified_by.username')
    license_document_url = serializers.SerializerMethodField()

    class Meta:
        model = Pharmacy
        fields = [
            'id', 'name', 'license_number', 'license_document', 'license_document_url',
            'verification_status', 'rejection_reason', 'phone_number', 'email',
            'address', 'city', 'latitude', 'longitude', 'opening_time', 'closing_time',
            'is_active', 'is_verified', 'verified_at', 'verified_by_username',
            'owner_username', 'owner_email', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'verification_status', 'rejection_reason', 'is_verified', 
            'verified_at', 'verified_by_username', 'created_at', 'updated_at'
        ]

    def get_license_document_url(self, obj):
        request = self.context.get('request')
        if obj.license_document:
            if request:
                return request.build_absolute_uri(obj.license_document.url)
            return obj.license_document.url
        return None


class PharmacyPublicSerializer(serializers.ModelSerializer):
    """
    Sanitized marketplace serializer showing public store details.
    Only approved pharmacies should be rendered to marketplace shoppers.
    """
    class Meta:
        model = Pharmacy
        fields = [
            'id', 'name', 'phone_number', 'email', 'address', 'city',
            'latitude', 'longitude', 'opening_time', 'closing_time',
            'is_active', 'is_verified'
        ]


class PharmacyVerificationActionSerializer(serializers.Serializer):
    """
    Serializer for Super Admin to approve or reject a pharmacy application.
    """
    action = serializers.ChoiceField(choices=['APPROVE', 'REJECT'])
    rejection_reason = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs['action'] == 'REJECT' and not attrs.get('rejection_reason'):
            raise serializers.ValidationError({"rejection_reason": "A reason is required when rejecting a pharmacy application."})
        return attrs


class PharmacyEmployeeSerializer(serializers.ModelSerializer):
    """
    Serializer for listing and creating pharmacy staff members with granular permissions.
    """
    username = serializers.CharField(source='user.username', required=True)
    email = serializers.EmailField(source='user.email', required=True)
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    phone_number = serializers.CharField(source='user.phone_number', required=False, allow_blank=True)

    class Meta:
        model = PharmacyEmployee
        fields = [
            'id', 'username', 'email', 'password', 'first_name', 'last_name', 'phone_number',
            'can_manage_inventory', 'can_process_sales', 'can_view_reports', 'can_manage_orders',
            'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        user_data = validated_data.pop('user')
        password = validated_data.pop('password')
        pharmacy = self.context['pharmacy']

        with transaction.atomic():
            user = User.objects.create_user(
                username=user_data['username'],
                email=user_data['email'],
                password=password,
                first_name=user_data.get('first_name', ''),
                last_name=user_data.get('last_name', ''),
                phone_number=user_data.get('phone_number', ''),
                role=UserRole.PHARMACY_EMPLOYEE,
                city=pharmacy.city,
                address=pharmacy.address,
            )

            employee = PharmacyEmployee.objects.create(
                pharmacy=pharmacy,
                user=user,
                **validated_data
            )
            return employee
