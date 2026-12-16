from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
import secrets
import string
from accounts.models import UserRole, AccountStatus, normalize_email_address, normalize_phone_number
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
    is_currently_open = serializers.ReadOnlyField()

    class Meta:
        model = Pharmacy
        fields = [
            'id', 'name', 'license_number', 'license_document', 'license_document_url',
            'verification_status', 'rejection_reason', 'phone_number', 'email',
            'address', 'city', 'area', 'latitude', 'longitude', 'opening_time', 'closing_time',
            'is_active', 'is_manually_open', 'manual_reopen_at', 'is_currently_open',
            'default_show_price_online', 'allow_bill_discounts', 'bill_prefix', 'invoice_header', 'receipt_footer',
            'delivery_enabled', 'delivery_fee_type', 'delivery_fixed_fee', 'delivery_per_km_fee',
            'delivery_free_above', 'delivery_min_order', 'delivery_areas_json',
            'delivery_estimated_time', 'delivery_instructions',
            'is_suspended', 'suspension_reason', 'is_verified', 'verified_at', 'verified_by_username',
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
    is_currently_open = serializers.ReadOnlyField()

    class Meta:
        model = Pharmacy
        fields = [
            'id', 'name', 'license_number', 'phone_number', 'email', 'address', 'city', 'area',
            'latitude', 'longitude', 'opening_time', 'closing_time',
            'is_active', 'is_verified', 'is_currently_open', 'is_manually_open',
            'distance_km', 'distance_text'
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
    Serializer for listing, creating, and updating pharmacy staff members with roles,
    granular permissions, password permissions, and lifecycle status.
    Email is the primary login identifier; internal username is auto-generated if omitted.
    """
    username = serializers.CharField(source='user.username', required=False, allow_blank=True)
    email = serializers.EmailField(source='user.email', required=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True, validators=[validate_password])
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    phone_number = serializers.CharField(source='user.phone_number', required=False, allow_blank=True, allow_null=True)
    role_id = serializers.PrimaryKeyRelatedField(
        queryset=PharmacyRole.objects.all(),
        source='role',
        required=False,
        allow_null=True
    )
    is_active = serializers.BooleanField(default=True, required=False)
    can_change_password = serializers.BooleanField(default=True, required=False)
    must_change_password = serializers.BooleanField(required=False)

    class Meta:
        model = PharmacyEmployee
        fields = [
            'id', 'username', 'email', 'password', 'first_name', 'last_name', 'phone_number',
            'role_id', 'role_name',
            'can_manage_inventory', 'can_process_sales', 'can_view_reports', 'can_manage_orders',
            'can_confirm_phone_orders', 'can_change_password', 'must_change_password',
            'account_status', 'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def validate_username(self, value):
        clean = (value or '').strip()
        if not clean:
            return ''
        instance = getattr(self, 'instance', None)
        qs = User.objects.filter(username__iexact=clean)
        if instance:
            qs = qs.exclude(id=instance.user.id)
        if qs.exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return clean

    def validate_email(self, value):
        clean_email = normalize_email_address(value)
        instance = getattr(self, 'instance', None)
        qs = User.objects.filter(email__iexact=clean_email)
        if instance:
            qs = qs.exclude(id=instance.user.id)
        if qs.exists():
            raise serializers.ValidationError("This email address is already registered with another account.")
        return clean_email

    def validate_phone_number(self, value):
        norm_phone = normalize_phone_number(value)
        if norm_phone:
            instance = getattr(self, 'instance', None)
            qs = User.objects.filter(phone_number=norm_phone)
            if instance:
                qs = qs.exclude(id=instance.user.id)
            if qs.exists():
                raise serializers.ValidationError("This contact number is already registered with another account.")
        return norm_phone

    def create(self, validated_data):
        user_data = validated_data.pop('user')
        raw_password = (validated_data.pop('password', '') or '').strip()
        if not raw_password:
            alphabet = string.ascii_letters + string.digits + '!@#$%'
            raw_password = ''.join(secrets.choice(alphabet) for _ in range(12))

        pharmacy = self.context['pharmacy']
        clean_email = normalize_email_address(user_data['email'])
        username = (user_data.get('username') or '').strip()
        if not username:
            base = clean_email.split('@')[0] or 'staff'
            base = ''.join(ch for ch in base if ch.isalnum() or ch in ('_', '.'))[:24] or 'staff'
            username = base
            counter = 1
            while User.objects.filter(username__iexact=username).exists():
                username = f"{base}_{counter}"
                counter += 1

        can_change = validated_data.get('can_change_password', True)
        must_change = validated_data.get('must_change_password', can_change)
        validated_data['must_change_password'] = must_change
        validated_data['is_active'] = True
        emp_status = 'PASSWORD_CHANGE_REQUIRED' if must_change else 'ACTIVE'
        validated_data['account_status'] = emp_status

        with transaction.atomic():
            user = User.objects.create_user(
                username=username,
                email=clean_email,
                password=raw_password,
                first_name=user_data.get('first_name', ''),
                last_name=user_data.get('last_name', ''),
                phone_number=normalize_phone_number(user_data.get('phone_number')),
                role=UserRole.PHARMACY_EMPLOYEE,
                city=pharmacy.city,
                address=pharmacy.address,
                is_email_verified=True,
                account_status=AccountStatus.PASSWORD_CHANGE_REQUIRED if must_change else AccountStatus.ACTIVE,
            )

            employee = PharmacyEmployee.objects.create(
                pharmacy=pharmacy,
                user=user,
                **validated_data
            )
            employee._transient_temp_password = raw_password
            return employee

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', None)
        password = (validated_data.pop('password', '') or '').strip()

        with transaction.atomic():
            if user_data:
                for attr, val in user_data.items():
                    if attr == 'username' and not val:
                        continue
                    if attr == 'email':
                        val = normalize_email_address(val)
                    if attr == 'phone_number':
                        val = normalize_phone_number(val)
                    setattr(instance.user, attr, val)
            if password:
                instance.user.set_password(password)
            if 'is_active' in validated_data:
                instance.user.is_active = validated_data['is_active']
                if not validated_data['is_active']:
                    validated_data['account_status'] = 'DEACTIVATED'
                    instance.user.account_status = AccountStatus.DEACTIVATED
                elif instance.user.account_status == AccountStatus.DEACTIVATED:
                    validated_data['account_status'] = 'ACTIVE'
                    instance.user.account_status = AccountStatus.ACTIVE
            instance.user.save()

            for attr, val in validated_data.items():
                setattr(instance, attr, val)
            instance.save()

        return instance
