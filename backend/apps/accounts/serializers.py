from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from accounts.models import UserRole
from pharmacies.models import Pharmacy, PharmacyStatus, PharmacyEmployee

User = get_user_model()


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT Serializer embedding user role, pharmacy tenant ID, and permissions
    into both token payload and authentication response body.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Custom claims in JWT payload
        token['username'] = user.username
        token['email'] = user.email
        token['role'] = user.role
        
        pharmacy = user.pharmacy
        if pharmacy:
            token['pharmacy_id'] = pharmacy.id
            token['pharmacy_name'] = pharmacy.name
            token['is_verified'] = pharmacy.is_verified
        else:
            token['pharmacy_id'] = None
            token['pharmacy_name'] = None
            token['is_verified'] = False

        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        pharmacy = user.pharmacy
        pharmacy_info = None
        permissions_dict = {
            'can_manage_inventory': False,
            'can_process_sales': False,
            'can_view_reports': False,
            'can_manage_orders': False,
        }

        if user.is_superadmin or user.is_pharmacy_owner:
            permissions_dict = {k: True for k in permissions_dict}
        elif user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            emp = user.employee_profile
            permissions_dict = {
                'can_manage_inventory': emp.can_manage_inventory,
                'can_process_sales': emp.can_process_sales,
                'can_view_reports': emp.can_view_reports,
                'can_manage_orders': emp.can_manage_orders,
            }

        if pharmacy:
            pharmacy_info = {
                'id': pharmacy.id,
                'name': pharmacy.name,
                'license_number': pharmacy.license_number,
                'verification_status': pharmacy.verification_status,
                'is_verified': pharmacy.is_verified,
                'city': pharmacy.city,
                'address': pharmacy.address,
                'phone_number': pharmacy.phone_number,
                'opening_time': str(pharmacy.opening_time),
                'closing_time': str(pharmacy.closing_time),
            }

        data['user'] = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': user.role,
            'phone_number': user.phone_number,
            'city': user.city,
            'pharmacy': pharmacy_info,
            'permissions': permissions_dict,
        }
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for retrieving and updating user profile information."""
    pharmacy_id = serializers.SerializerMethodField()
    pharmacy_name = serializers.SerializerMethodField()
    pharmacy_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 
            'role', 'phone_number', 'address', 'city', 'latitude', 
            'longitude', 'profile_picture', 'created_at',
            'pharmacy_id', 'pharmacy_name', 'pharmacy_status'
        ]
        read_only_fields = ['id', 'username', 'role', 'created_at', 'pharmacy_id', 'pharmacy_name', 'pharmacy_status']

    def get_pharmacy_id(self, obj):
        p = obj.pharmacy
        return p.id if p else None

    def get_pharmacy_name(self, obj):
        p = obj.pharmacy
        return p.name if p else None

    def get_pharmacy_status(self, obj):
        p = obj.pharmacy
        return p.verification_status if p else None


class CustomerRegisterSerializer(serializers.ModelSerializer):
    """Registration serializer for Retail Customers."""
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm', 'first_name', 'last_name', 'phone_number', 'address', 'city']

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        user = User(
            **validated_data,
            role=UserRole.CUSTOMER
        )
        user.set_password(password)
        user.save()
        return user


class PharmacyOwnerRegisterSerializer(serializers.Serializer):
    """
    Atomic registration serializer for Pharmacy Owners and their initial Pharmacy record.
    Accepts user details, pharmacy profile info, and optional license file upload.
    """
    # User fields
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    owner_phone = serializers.CharField(max_length=20, required=False, allow_blank=True)

    # Pharmacy fields
    pharmacy_name = serializers.CharField(max_length=255)
    license_number = serializers.CharField(max_length=100)
    license_document = serializers.FileField(required=False, allow_null=True)
    store_phone = serializers.CharField(max_length=20)
    store_email = serializers.EmailField(required=False, allow_blank=True)
    address = serializers.CharField()
    city = serializers.CharField(max_length=100)
    latitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    longitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    opening_time = serializers.TimeField(default='08:00:00')
    closing_time = serializers.TimeField(default='23:00:00')

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_license_number(self, value):
        if Pharmacy.objects.filter(license_number__iexact=value).exists():
            raise serializers.ValidationError("A pharmacy with this license number is already registered.")
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        with transaction.atomic():
            # 1. Create User
            user = User(
                username=validated_data['username'],
                email=validated_data['email'],
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                phone_number=validated_data.get('owner_phone', ''),
                role=UserRole.PHARMACY_OWNER,
                city=validated_data['city'],
                address=validated_data['address'],
                latitude=validated_data.get('latitude'),
                longitude=validated_data.get('longitude'),
            )
            user.set_password(validated_data['password'])
            user.save()

            # 2. Create Pharmacy record (Pending verification)
            pharmacy = Pharmacy.objects.create(
                owner=user,
                name=validated_data['pharmacy_name'],
                license_number=validated_data['license_number'],
                license_document=validated_data.get('license_document'),
                phone_number=validated_data['store_phone'],
                email=validated_data.get('store_email') or user.email,
                address=validated_data['address'],
                city=validated_data['city'],
                latitude=validated_data.get('latitude'),
                longitude=validated_data.get('longitude'),
                opening_time=validated_data.get('opening_time', '08:00:00'),
                closing_time=validated_data.get('closing_time', '23:00:00'),
                verification_status=PharmacyStatus.PENDING,
            )
            return user
