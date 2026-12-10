from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.db.models import Q
from accounts.models import (
    UserRole,
    AccountStatus,
    AuditLog,
    PendingRegistration,
    normalize_email_address,
    normalize_phone_number,
)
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

    email = serializers.EmailField(required=False, write_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Allow callers to send either {email, password} or {username: email, password}
        if 'username' in self.fields:
            self.fields['username'].required = False

    def validate(self, attrs):
        raw_identifier = (attrs.get('email') or attrs.get('username') or '').strip()
        if not raw_identifier:
            raise serializers.ValidationError(
                {"detail": "Please enter your registered email address and password."}
            )
        if '@' not in raw_identifier:
            raise serializers.ValidationError(
                {"detail": "Please sign in using your registered email address and password."}
            )

        clean_email = normalize_email_address(raw_identifier)
        matched_user = User.objects.filter(email__iexact=clean_email).first()

        if matched_user:
            if matched_user.account_status in (AccountStatus.DELETED, AccountStatus.DEACTIVATED) or not matched_user.is_active:
                raise serializers.ValidationError(
                    {"detail": "This account has been deactivated. Please contact your pharmacy owner or DispensaryCare support."}
                )
            if matched_user.is_suspended:
                raise serializers.ValidationError(
                    {"detail": matched_user.suspension_reason or "This account has been suspended by the platform administrator."}
                )
            if not matched_user.is_email_verified:
                raise serializers.ValidationError(
                    {"detail": "Please verify your email address via OTP before signing in."}
                )
            if matched_user.is_pharmacy_employee:
                emp_profile = getattr(matched_user, 'employee_profile', None)
                if not emp_profile or not emp_profile.is_active or emp_profile.account_status in ('DEACTIVATED', 'DELETED'):
                    raise serializers.ValidationError(
                        {"detail": "Your staff account has been deactivated by the pharmacy owner."}
                    )
                if not emp_profile.pharmacy or not emp_profile.pharmacy.is_active:
                    raise serializers.ValidationError(
                        {"detail": "Your associated pharmacy is currently inactive."}
                    )
            attrs['username'] = matched_user.username
        else:
            attrs['username'] = clean_email

        attrs.pop('email', None)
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

        can_change_password = True
        must_change_password = False
        effective_status = user.account_status
        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            emp_prof = user.employee_profile
            can_change_password = emp_prof.can_change_password
            must_change_password = emp_prof.must_change_password
            effective_status = emp_prof.account_status or effective_status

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
            'account_status': effective_status,
            'can_change_password': can_change_password,
            'must_change_password': must_change_password,
            'pharmacy': pharmacy_info,
            'permissions': permissions_dict,
        }
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for retrieving and updating user profile information."""
    pharmacy_id = serializers.SerializerMethodField()
    pharmacy_name = serializers.SerializerMethodField()
    pharmacy_status = serializers.SerializerMethodField()
    pharmacy = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    employee_role = serializers.SerializerMethodField()
    role_name = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()
    can_change_password = serializers.SerializerMethodField()
    must_change_password = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'employee_role', 'role_name', 'permissions', 'phone_number', 'address', 'city', 'area', 'latitude', 
            'longitude', 'profile_picture', 'is_email_verified', 'is_suspended', 'account_status',
            'can_change_password', 'must_change_password', 'created_at',
            'pharmacy_id', 'pharmacy_name', 'pharmacy_status', 'pharmacy'
        ]
        read_only_fields = [
            'id', 'username', 'role', 'employee_role', 'role_name', 'permissions', 'is_email_verified', 'is_suspended',
            'account_status', 'can_change_password', 'must_change_password',
            'created_at', 'pharmacy_id', 'pharmacy_name', 'pharmacy_status', 'pharmacy'
        ]

    def get_can_change_password(self, obj):
        if obj.is_pharmacy_employee and hasattr(obj, 'employee_profile'):
            return obj.employee_profile.can_change_password
        return True

    def get_must_change_password(self, obj):
        if obj.is_pharmacy_employee and hasattr(obj, 'employee_profile'):
            return obj.employee_profile.must_change_password
        return obj.account_status == AccountStatus.PASSWORD_CHANGE_REQUIRED

    def get_pharmacy(self, obj):
        p = obj.pharmacy
        if not p:
            return None
        return {
            'id': p.id,
            'name': p.name,
            'license_number': p.license_number,
            'verification_status': p.verification_status,
            'is_verified': p.is_verified,
            'is_suspended': p.is_suspended,
            'city': p.city,
            'area': p.area,
            'address': p.address,
            'phone_number': p.phone_number,
            'opening_time': str(p.opening_time),
            'closing_time': str(p.closing_time),
        }

    def validate_email(self, value):
        clean_email = normalize_email_address(value)
        qs = User.objects.filter(email__iexact=clean_email)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This email address is already registered with another account.")
        return clean_email

    def validate_phone_number(self, value):
        norm_phone = normalize_phone_number(value)
        if norm_phone:
            qs = User.objects.filter(phone_number=norm_phone)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("This contact number is already registered with another account.")
        return norm_phone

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


class CustomerRegisterSerializer(serializers.Serializer):
    """
    Registration serializer for Retail Customers.
    Creates/updates a temporary PendingRegistration and sends a 5-minute email OTP.
    Permanent User records are created ONLY after successful OTP verification.
    """
    full_name = serializers.CharField(write_only=True, required=True, min_length=2)
    email = serializers.EmailField(required=True)
    phone_number = serializers.CharField(required=True, min_length=7, max_length=20)
    city = serializers.CharField(required=True, min_length=2, max_length=100)
    area = serializers.CharField(required=False, allow_blank=True, default='')
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)

    def validate_email(self, value):
        PendingRegistration.cleanup_expired()
        clean_email = normalize_email_address(value)
        if User.objects.filter(email__iexact=clean_email).exists():
            raise serializers.ValidationError("An account with this email address already exists. Please sign in.")
        return clean_email

    def validate_phone_number(self, value):
        norm_phone = normalize_phone_number(value)
        if not norm_phone or len(norm_phone) < 7:
            raise serializers.ValidationError("Please provide a valid contact phone number.")
        if User.objects.filter(phone_number=norm_phone).exists():
            raise serializers.ValidationError("This contact number is already registered with another account.")
        return norm_phone

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        full_name = validated_data['full_name'].strip()
        password = validated_data['password']
        email = validated_data['email'].strip().lower()

        name_parts = full_name.split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        existing_pending = PendingRegistration.objects.filter(
            email__iexact=email
        ).order_by('-created_at').first()

        if existing_pending:
            pending = existing_pending
            pending.role = UserRole.CUSTOMER
            pending.first_name = first_name
            pending.last_name = last_name
            pending.phone_number = validated_data['phone_number']
            pending.city = validated_data['city']
            pending.area = validated_data.get('area', '')
            pending.password_hash = make_password(password)
            pending.expires_at = PendingRegistration.default_expiry()
            pending.save()
        else:
            pending = PendingRegistration.objects.create(
                role=UserRole.CUSTOMER,
                email=email,
                first_name=first_name,
                last_name=last_name,
                phone_number=validated_data['phone_number'],
                city=validated_data['city'],
                area=validated_data.get('area', ''),
                password_hash=make_password(password),
                expires_at=PendingRegistration.default_expiry(),
            )

        email_sent, email_msg, cooldown = send_verification_otp(
            pending.email,
            purpose='REGISTRATION',
            is_resend=bool(existing_pending),
            recipient_name=first_name,
        )
        pending._email_sent = email_sent
        pending._email_message = email_msg
        pending._cooldown_seconds = cooldown

        AuditLog.log_action(
            action='CUSTOMER_PENDING_REGISTERED',
            target_type='PendingRegistration',
            target_id=str(pending.registration_token),
            details={'email': pending.email, 'city': pending.city}
        )
        return pending


class VerifyOTPSerializer(serializers.Serializer):
    """Payload to verify email OTP."""
    email = serializers.EmailField(required=True)
    otp = serializers.CharField(required=True, min_length=4, max_length=10)
    purpose = serializers.CharField(required=False, default='REGISTRATION')


class UpdatePendingEmailSerializer(serializers.Serializer):
    """Allows a user to correct a mistakenly entered email during pending registration."""
    pending_token = serializers.UUIDField(required=True)
    new_email = serializers.EmailField(required=True)

    def validate_new_email(self, value):
        PendingRegistration.cleanup_expired()
        clean_email = normalize_email_address(value)
        if User.objects.filter(email__iexact=clean_email).exists():
            raise serializers.ValidationError("An account with this email address already exists. Please sign in.")
        return clean_email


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
    # User fields (username optional; email+password is the unified login)
    username = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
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
        clean_un = (value or '').strip()
        if clean_un and User.objects.filter(username__iexact=clean_un).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return clean_un

    def validate_email(self, value):
        PendingRegistration.cleanup_expired()
        clean_email = normalize_email_address(value)
        if User.objects.filter(email__iexact=clean_email).exists():
            raise serializers.ValidationError("An account with this email address is already registered.")
        return clean_email

    def validate_owner_phone(self, value):
        norm_phone = normalize_phone_number(value)
        if norm_phone and User.objects.filter(phone_number=norm_phone).exists():
            raise serializers.ValidationError("This contact number is already registered with another account.")
        return norm_phone

    def validate_store_phone(self, value):
        norm_phone = normalize_phone_number(value)
        if not norm_phone or len(norm_phone) < 7:
            raise serializers.ValidationError("Please provide a valid pharmacy contact number.")
        return norm_phone

    def validate_license_number(self, value):
        if Pharmacy.objects.filter(license_number__iexact=value).exists():
            raise serializers.ValidationError("A pharmacy with this license number is already registered.")
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        owner_phone = validated_data.get('owner_phone') or validated_data.get('store_phone')
        norm_owner_phone = normalize_phone_number(owner_phone)
        if norm_owner_phone and User.objects.filter(phone_number=norm_owner_phone).exists():
            raise serializers.ValidationError({"store_phone": "This contact number is already registered with another account."})

        clean_email = validated_data['email'].strip().lower()
        existing_pending = PendingRegistration.objects.filter(email__iexact=clean_email).order_by('-created_at').first()

        pharmacy_payload = {
            'preferred_username': (validated_data.get('username') or '').strip(),
            'pharmacy_name': validated_data['pharmacy_name'],
            'license_number': validated_data['license_number'],
            'pharmacy_phone': validated_data['store_phone'],
            'store_email': validated_data.get('store_email') or clean_email,
            'pharmacy_address': validated_data['address'],
            'pharmacy_city': validated_data['city'],
            'pharmacy_area': validated_data.get('area', ''),
            'latitude': str(validated_data['latitude']) if validated_data.get('latitude') is not None else None,
            'longitude': str(validated_data['longitude']) if validated_data.get('longitude') is not None else None,
            'opening_time': str(validated_data.get('opening_time', '08:00:00')),
            'closing_time': str(validated_data.get('closing_time', '23:00:00')),
        }

        if existing_pending:
            pending = existing_pending
            pending.role = UserRole.PHARMACY_OWNER
            pending.first_name = validated_data.get('first_name', '')
            pending.last_name = validated_data.get('last_name', '')
            pending.phone_number = norm_owner_phone
            pending.city = validated_data['city']
            pending.area = validated_data.get('area', '')
            pending.password_hash = make_password(validated_data['password'])
            pending.pharmacy_payload = pharmacy_payload
            pending.expires_at = PendingRegistration.default_expiry()
            pending.save()
        else:
            pending = PendingRegistration.objects.create(
                role=UserRole.PHARMACY_OWNER,
                email=clean_email,
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                phone_number=norm_owner_phone,
                city=validated_data['city'],
                area=validated_data.get('area', ''),
                password_hash=make_password(validated_data['password']),
                pharmacy_payload=pharmacy_payload,
                expires_at=PendingRegistration.default_expiry(),
            )

        email_sent, email_msg, cooldown = send_verification_otp(
            pending.email,
            purpose='REGISTRATION',
            is_resend=bool(existing_pending),
            recipient_name=pending.first_name or validated_data['pharmacy_name'],
        )
        pending._email_sent = email_sent
        pending._email_message = email_msg
        pending._cooldown_seconds = cooldown

        AuditLog.log_action(
            action='PHARMACY_PENDING_REGISTERED',
            target_type='PendingRegistration',
            target_id=str(pending.registration_token),
            details={'email': pending.email, 'license_number': pharmacy_payload['license_number'], 'city': pending.city}
        )
        return pending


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


class ChangePasswordSerializer(serializers.Serializer):
    """Payload for authenticated user password change."""
    current_password = serializers.CharField(write_only=True, required=True)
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
