from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from accounts.models import UserRole
from .models import Pharmacy, PharmacyStatus, PharmacyEmployee, PharmacyRole

User = get_user_model()


class PharmacyRoleSerializer(serializers.ModelSerializer):
    """
    Serializer for predefined and custom pharmacy roles.
    Includes grouped permission matrix.
    """
    class Meta:
        model = PharmacyRole
        fields = [
            'id', 'name', 'code', 'description',
            'can_view_dashboard', 'can_manage_inventory', 'can_inward_stock', 'can_outward_stock',
            'can_process_sales', 'can_apply_discounts', 'can_view_reports', 'can_manage_orders',
            'can_confirm_phone_orders', 'can_manage_employees', 'can_manage_settings',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']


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
            'address', 'city', 'area', 'latitude', 'longitude', 'opening_time', 'closing_time',
            'is_active', 'is_suspended', 'suspension_reason', 'is_verified', 'verified_at', 'verified_by_username',
            'owner_username', 'owner_email', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'verification_status', 'rejection_reason', 'is_verified', 
            'verified_at', 'verified_by_username', 'created_at', 'updated_at'
        ]

    def validate_latitude(self, value):
        if value is not None and not (-90 <= value <= 90):
            raise serializers.ValidationError("Latitude must be between -90 and 90 degrees.")
        return value

    def validate_longitude(self, value):
        if value is not None and not (-180 <= value <= 180):
            raise serializers.ValidationError("Longitude must be between -180 and 180 degrees.")
        return value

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
    Only approved, non-suspended pharmacies are rendered to marketplace shoppers.
    Includes distance calculation when customer coordinates are supplied.
    """
    distance_km = serializers.FloatField(read_only=True, required=False, allow_null=True)
    distance_text = serializers.SerializerMethodField()

    class Meta:
        model = Pharmacy
        fields = [
            'id', 'name', 'license_number', 'phone_number', 'email', 'address', 'city', 'area',
            'latitude', 'longitude', 'opening_time', 'closing_time',
            'is_active', 'is_verified', 'distance_km', 'distance_text'
        ]

    def get_distance_text(self, obj):
        dist = getattr(obj, 'distance_km', None)
        if dist is not None:
            if dist < 1.0:
                meters = int(dist * 1000)
                return f"{meters} m away"
            return f"{dist:.1f} km away"
        return None


class PharmacyVerificationActionSerializer(serializers.Serializer):
    """
    Serializer for Super Admin to approve or reject a pharmacy application.
    """
    action = serializers.ChoiceField(choices=['APPROVE', 'REJECT', 'SUSPEND', 'REACTIVATE'])
    rejection_reason = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs['action'] in ['REJECT', 'SUSPEND'] and not attrs.get('rejection_reason'):
            raise serializers.ValidationError({"rejection_reason": f"A reason is required when {attrs['action'].lower()}ing a pharmacy."})
        return attrs


class PharmacyEmployeeSerializer(serializers.ModelSerializer):
    """
    Serializer for listing, creating, and updating pharmacy staff members with roles and granular permissions.
    """
    username = serializers.CharField(source='user.username', required=True)
    email = serializers.EmailField(source='user.email', required=True)
    password = serializers.CharField(write_only=True, required=False, validators=[validate_password])
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    phone_number = serializers.CharField(source='user.phone_number', required=False, allow_blank=True)
    role_id = serializers.PrimaryKeyRelatedField(
        queryset=PharmacyRole.objects.all(),
        source='role',
        required=False,
        allow_null=True
    )

    class Meta:
        model = PharmacyEmployee
        fields = [
            'id', 'username', 'email', 'password', 'first_name', 'last_name', 'phone_number',
            'role_id', 'role_name',
            'can_manage_inventory', 'can_process_sales', 'can_view_reports', 'can_manage_orders',
            'can_confirm_phone_orders',
            'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def validate_username(self, value):
        instance = getattr(self, 'instance', None)
        qs = User.objects.filter(username__iexact=value)
        if instance:
            qs = qs.exclude(id=instance.user.id)
        if qs.exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        instance = getattr(self, 'instance', None)
        qs = User.objects.filter(email__iexact=value)
        if instance:
            qs = qs.exclude(id=instance.user.id)
        if qs.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        user_data = validated_data.pop('user')
        password = validated_data.pop('password', 'StaffPass123!')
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
                is_email_verified=True
            )

            employee = PharmacyEmployee.objects.create(
                pharmacy=pharmacy,
                user=user,
                **validated_data
            )
            return employee

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', None)
        password = validated_data.pop('password', None)

        with transaction.atomic():
            if user_data:
                for attr, val in user_data.items():
                    setattr(instance.user, attr, val)
            if password:
                instance.user.set_password(password)
            instance.user.save()

            for attr, val in validated_data.items():
                setattr(instance, attr, val)
            instance.save()

        return instance
