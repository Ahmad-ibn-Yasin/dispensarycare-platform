from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from accounts.models import UserRole, AuditLog
from pharmacies.models import Pharmacy, PharmacyStatus, PharmacyEmployee
from accounts.otp_service import send_verification_otp

User = get_user_model()


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT Serializer embedding user role, pharmacy tenant ID, and permissions
    into both token payload and authentication response body.
    Blocks suspended users and enforces email verification for customer orders.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Custom claims in JWT payload
        token['username'] = user.username
        token['email'] = user.email
        token['role'] = user.role
        token['is_email_verified'] = user.is_email_verified
        
        pharmacy = user.pharmacy
        if pharmacy:
            token['pharmacy_id'] = pharmacy.id
            token['pharmacy_name'] = pharmacy.name
            token['is_verified'] = pharmacy.is_verified
        else:
            token['pharmacy_id'] = None
            token['pharmacy_name'] = None
            token['is_verified'] = False

        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            emp = user.employee_profile
            token['employee_role'] = emp.role.code if emp.role else 'CUSTOM'
            token['role_name'] = emp.role_name

        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        if user.is_suspended:
            raise serializers.ValidationError(
                {"detail": user.suspension_reason or "This account has been suspended by the platform administrator."}
            )

        pharmacy = user.pharmacy
        pharmacy_info = None
        permissions_dict = {
            'can_manage_inventory': False,
            'can_process_sales': False,
            'can_view_reports': False,
            'can_manage_orders': False,
            'can_confirm_phone_orders': False,
        }

        employee_role = None
        role_name = None

        if user.is_superadmin or user.is_pharmacy_owner:
            permissions_dict = {k: True for k in permissions_dict}
        elif user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            emp = user.employee_profile
            role_name = emp.role_name
            if emp.role and emp.role.code:
                employee_role = emp.role.code
            elif 'MANAGER' in emp.role_name.upper():
                employee_role = 'MANAGER'
            elif 'PHARMACIST' in emp.role_name.upper():
                employee_role = 'PHARMACIST'
            elif 'CASHIER' in emp.role_name.upper():
                employee_role = 'CASHIER'
            elif 'INVENTORY' in emp.role_name.upper():
                employee_role = 'INVENTORY_MANAGER'
            elif 'ORDER' in emp.role_name.upper():
                employee_role = 'ORDER_HANDLER'
            else:
                employee_role = 'CUSTOM'

            permissions_dict = {
                'can_manage_inventory': emp.has_perm('can_manage_inventory'),
                'can_process_sales': emp.has_perm('can_process_sales'),
                'can_view_reports': emp.has_perm('can_view_reports'),
                'can_manage_orders': emp.has_perm('can_manage_orders'),
                'can_confirm_phone_orders': emp.has_perm('can_confirm_phone_orders'),
            }

        if pharmacy:
            pharmacy_info = {
                'id': pharmacy.id,
                'name': pharmacy.name,
                'license_number': pharmacy.license_number,
                'verification_status': pharmacy.verification_status,
                'is_verified': pharmacy.is_verified,
                'is_suspended': pharmacy.is_suspended,
                'city': pharmacy.city,
                'area': pharmacy.area,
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
            'employee_role': employee_role,
            'role_name': role_name,
            'phone_number': user.phone_number,
            'city': user.city,
            'area': user.area,
            'is_email_verified': user.is_email_verified,
            'pharmacy': pharmacy_info,
            'permissions': permissions_dict,
        }
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for retrieving and updating user profile information."""
    pharmacy_id = serializers.SerializerMethodField()
    pharmacy_name = serializers.SerializerMethodField()
    pharmacy_status = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    employee_role = serializers.SerializerMethodField()
    role_name = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'employee_role', 'role_name', 'permissions', 'phone_number', 'address', 'city', 'area', 'latitude', 
            'longitude', 'profile_picture', 'is_email_verified', 'is_suspended', 'created_at',
            'pharmacy_id', 'pharmacy_name', 'pharmacy_status'
        ]
        read_only_fields = [
            'id', 'username', 'role', 'employee_role', 'role_name', 'permissions', 'is_email_verified', 'is_suspended', 
            'created_at', 'pharmacy_id', 'pharmacy_name', 'pharmacy_status'
        ]

    def get_full_name(self, obj):
        name = f"{obj.first_name} {obj.last_name}".strip()
        return name if name else obj.username

    def get_employee_role(self, obj):
        if obj.is_pharmacy_employee and hasattr(obj, 'employee_profile'):
            emp = obj.employee_profile
            return emp.role.code if emp.role else 'CUSTOM'
        return None

    def get_role_name(self, obj):
        if obj.is_pharmacy_employee and hasattr(obj, 'employee_profile'):
            return obj.employee_profile.role_name
        return None

    def get_permissions(self, obj):
        if obj.is_superadmin or obj.is_pharmacy_owner:
            return {
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': True,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
            }
        if obj.is_pharmacy_employee and hasattr(obj, 'employee_profile'):
            emp = obj.employee_profile
            return {
                'can_manage_inventory': emp.has_perm('can_manage_inventory'),
                'can_process_sales': emp.has_perm('can_process_sales'),
                'can_view_reports': emp.has_perm('can_view_reports'),
                'can_manage_orders': emp.has_perm('can_manage_orders'),
                'can_confirm_phone_orders': emp.has_perm('can_confirm_phone_orders'),
            }
        return {
            'can_manage_inventory': False,
            'can_process_sales': False,
            'can_view_reports': False,
            'can_manage_orders': False,
            'can_confirm_phone_orders': False,
        }
        name = f"{obj.first_name} {obj.last_name}".strip()
        return name if name else obj.username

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
    """
    Registration serializer for Retail Customers.
    Enforces compulsory fields: Full Name, Email, Phone Number, City, and Password confirmation.
    Triggers automatic email OTP generation upon submission.
    """
    full_name = serializers.CharField(write_only=True, required=True, min_length=2)
    email = serializers.EmailField(required=True)
    phone_number = serializers.CharField(required=True, min_length=7, max_length=20)
    city = serializers.CharField(required=True, min_length=2, max_length=100)
    area = serializers.CharField(required=False, allow_blank=True, default='')
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ['full_name', 'email', 'phone_number', 'city', 'area', 'password', 'password_confirm']

    def validate_email(self, value):
        clean_email = value.strip().lower()
        existing = User.objects.filter(email__iexact=clean_email).first()
        if existing:
            if existing.is_email_verified or existing.role != UserRole.CUSTOMER:
                raise serializers.ValidationError("An account with this email address already exists. Please sign in.")
            self._existing_unverified_user = existing
        else:
            self._existing_unverified_user = None
        return clean_email

    def validate_phone_number(self, value):
        clean_phone = value.strip()
        if len(clean_phone) < 7:
            raise serializers.ValidationError("Please provide a valid contact phone number.")
        return clean_phone

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        full_name = validated_data.pop('full_name').strip()
        password = validated_data.pop('password')
        email = validated_data['email'].strip().lower()

        # Split full name into first & last name
        name_parts = full_name.split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        existing_unverified = getattr(self, '_existing_unverified_user', None)
        if existing_unverified:
            user = existing_unverified
            user.first_name = first_name
            user.last_name = last_name
            user.phone_number = validated_data['phone_number']
            user.city = validated_data['city']
            user.area = validated_data.get('area', '')
            user.is_active = True
            user.set_password(password)
            user.save()
        else:
            # Generate a unique username derived from email prefix
            base_username = email.split('@')[0]
            username = base_username
            counter = 1
            while User.objects.filter(username=username).exists():
                username = f"{base_username}_{counter}"
                counter += 1

            user = User(
                username=username,
                email=email,
                first_name=first_name,
                last_name=last_name,
                phone_number=validated_data['phone_number'],
                city=validated_data['city'],
                area=validated_data.get('area', ''),
                role=UserRole.CUSTOMER,
                is_email_verified=False,
                is_active=True
            )
            user.set_password(password)
            user.save()

        # Generate and dispatch initial registration OTP
        email_sent, email_msg, _cooldown = send_verification_otp(
            user.email, purpose='REGISTRATION', user=user, is_resend=bool(existing_unverified)
        )
        user._email_sent = email_sent
        user._email_message = email_msg

        AuditLog.log_action(
            action='CUSTOMER_REGISTERED',
            user=user,
            target_type='User',
            target_id=user.id,
            details={'email': user.email, 'city': user.city}
        )
        return user


class VerifyOTPSerializer(serializers.Serializer):
    """Payload to verify email OTP."""
    email = serializers.EmailField(required=True)
    otp = serializers.CharField(required=True, min_length=4, max_length=10)
    purpose = serializers.CharField(required=False, default='REGISTRATION')


class ResendOTPSerializer(serializers.Serializer):
    """Payload to resend email OTP."""
    email = serializers.EmailField(required=True)
    purpose = serializers.CharField(required=False, default='REGISTRATION')


class GoogleAuthSerializer(serializers.Serializer):
    """Payload for Google OAuth ID token validation & profile completion."""
    credential = serializers.CharField(required=True, help_text="Google OAuth ID Token")
    phone_number = serializers.CharField(required=False, allow_blank=True, default='')
    city = serializers.CharField(required=False, allow_blank=True, default='')
    area = serializers.CharField(required=False, allow_blank=True, default='')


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
    area = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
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
                area=validated_data.get('area', ''),
                address=validated_data['address'],
                latitude=validated_data.get('latitude'),
                longitude=validated_data.get('longitude'),
                is_email_verified=False,  # Email OTP verified separately; pharmacy approval remains PENDING until Super Admin review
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
                area=validated_data.get('area', ''),
                latitude=validated_data.get('latitude'),
                longitude=validated_data.get('longitude'),
                opening_time=validated_data.get('opening_time', '08:00:00'),
                closing_time=validated_data.get('closing_time', '23:00:00'),
                verification_status=PharmacyStatus.PENDING,
            )

            AuditLog.log_action(
                action='PHARMACY_REGISTERED',
                user=user,
                pharmacy=pharmacy,
                target_type='Pharmacy',
                target_id=pharmacy.id,
                details={'license_number': pharmacy.license_number, 'city': pharmacy.city}
            )

        # Send verification OTP after transaction commits
        email_sent, email_msg, _cooldown = send_verification_otp(
            user.email, purpose='REGISTRATION', user=user, is_resend=False
        )
        user._email_sent = email_sent
        user._email_message = email_msg
        return user


class PasswordResetRequestSerializer(serializers.Serializer):
    """Payload to request a password reset email."""
    email = serializers.EmailField(required=True)
    portal = serializers.ChoiceField(
        choices=['customer', 'pharmacy'],
        required=False,
        default='customer'
    )


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Payload to confirm password reset with uid, token, and new password."""
    uid = serializers.CharField(required=True)
    token = serializers.CharField(required=True)
    new_password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(write_only=True, required=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({"new_password_confirm": "Passwords do not match."})
        return attrs


class AuditLogSerializer(serializers.ModelSerializer):
    """Read-only serializer for security audit logs."""
    username = serializers.CharField(source='user.username', read_only=True)
    pharmacy_name = serializers.CharField(source='pharmacy.name', read_only=True)

    class Meta:
        model = AuditLog
        fields = ['id', 'username', 'pharmacy_name', 'action', 'target_type', 'target_id', 'details', 'ip_address', 'created_at']
