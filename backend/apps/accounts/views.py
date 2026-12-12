import hmac
import os
from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.cache import cache
from django.conf import settings
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.db.models import Count, Sum, Q
from accounts.models import UserRole, AccountStatus, AuditLog, PendingRegistration
from accounts.serializers import (
    CustomTokenObtainPairSerializer,
    UserProfileSerializer,
    CustomerRegisterSerializer,
    PharmacyOwnerRegisterSerializer,
    VerifyOTPSerializer,
    ResendOTPSerializer,
    UpdatePendingEmailSerializer,
    GoogleAuthSerializer,
    AuditLogSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    ChangePasswordSerializer,
)
from accounts.otp_service import send_verification_otp, verify_customer_otp
from accounts.email_service import send_password_reset_email
from accounts.google_auth import verify_google_id_token, handle_google_authentication
from pharmacies.models import Pharmacy, PharmacyStatus
from orders.models import Order

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Takes user credentials and returns JWT access + refresh tokens
    along with authenticated role claims, pharmacy details, and permissions.
    """
    serializer_class = CustomTokenObtainPairSerializer


class RegisterCustomerView(APIView):
    """
    Endpoint for retail customers to register for the marketplace.
    Enforces Full Name, Email, Phone Number, City, and Password confirmation.
    Automatically generates and emails a 6-digit OTP for email verification.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = CustomerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            pending = serializer.save()
            email_sent = getattr(pending, '_email_sent', True)
            email_msg = getattr(pending, '_email_message', '')
            cooldown = getattr(pending, '_cooldown_seconds', 60)
            return Response({
                "message": (
                    "Registration initiated. A 6-digit verification code has been sent to your email (valid for 5 minutes)."
                    if email_sent
                    else f"Registration saved temporarily, but we could not send the verification email yet. {email_msg}"
                ),
                "email": pending.email,
                "pending_token": str(pending.registration_token),
                "requires_otp": True,
                "email_sent": email_sent,
                "cooldown_seconds": cooldown,
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VerifyOTPView(APIView):
    """
    Endpoint to verify customer email OTP.
    Activates verified status and returns JWT tokens upon success.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']
        purpose = serializer.validated_data.get('purpose', 'REGISTRATION')

        success, msg, user = verify_customer_otp(email, otp, purpose=purpose)
        if not success:
            return Response({"detail": msg}, status=status.HTTP_400_BAD_REQUEST)

        # Return authenticated session so customer can immediately start shopping
        tokens = None
        user_data = None
        if user:
            refresh = RefreshToken.for_user(user)
            tokens = {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            }
            user_data = UserProfileSerializer(user).data

        return Response({
            "message": msg,
            "verified": True,
            "tokens": tokens,
            "user": user_data
        }, status=status.HTTP_200_OK)


class ResendOTPView(APIView):
    """
    Endpoint to resend verification OTP with enforced cooldown and hourly anti-abuse limits.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ResendOTPSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        purpose = serializer.validated_data.get('purpose', 'REGISTRATION')

        PendingRegistration.cleanup_expired()
        user = User.objects.filter(email__iexact=email).first()
        pending = PendingRegistration.objects.filter(email__iexact=email).order_by('-created_at').first()
        if not user and not pending and purpose == 'REGISTRATION':
            return Response({
                "detail": "No active or pending registration was found for this email. It may have expired after 24 hours—please register again."
            }, status=status.HTTP_404_NOT_FOUND)

        recipient_name = (pending.first_name if pending else '') or ((user.first_name or user.username) if user else '')
        success, msg, cooldown = send_verification_otp(
            email, purpose=purpose, user=user, is_resend=True, recipient_name=recipient_name
        )

        if not success:
            return Response({
                "detail": msg,
                "cooldown_remaining": cooldown
            }, status=status.HTTP_429_TOO_MANY_REQUESTS if cooldown > 0 else status.HTTP_400_BAD_REQUEST)

        return Response({
            "message": msg,
            "cooldown_seconds": cooldown
        }, status=status.HTTP_200_OK)


class UpdatePendingEmailView(APIView):
    """
    Allows a user to correct a mistakenly entered email on an active PendingRegistration
    and dispatches a fresh 6-digit OTP to the corrected email address.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = UpdatePendingEmailSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        token = serializer.validated_data['pending_token']
        new_email = serializer.validated_data['new_email']

        pending = PendingRegistration.objects.filter(registration_token=token).first()
        if not pending or pending.is_expired:
            if pending:
                pending.delete()
            return Response(
                {"detail": "Your pending registration has expired or was not found. Please register again."},
                status=status.HTTP_404_NOT_FOUND
            )

        old_email = pending.email
        pending.email = new_email
        if pending.pharmacy_payload and pending.pharmacy_payload.get('store_email') == old_email:
            pending.pharmacy_payload['store_email'] = new_email
        pending.save(update_fields=['email', 'pharmacy_payload', 'updated_at'])

        sent, msg, cooldown = send_verification_otp(
            new_email,
            purpose='REGISTRATION',
            is_resend=False,
            recipient_name=pending.first_name or (pending.pharmacy_payload or {}).get('pharmacy_name', ''),
        )
        return Response({
            "message": msg if sent else f"Email updated to {new_email}, but email delivery failed. {msg}",
            "email": new_email,
            "pending_token": str(pending.registration_token),
            "email_sent": sent,
            "cooldown_seconds": cooldown,
        }, status=status.HTTP_200_OK)


class CleanupExpiredRegistrationsCronView(APIView):
    """
    Protected scheduled endpoint (Vercel Cron) to purge expired PendingRegistration (24h+)
    and expired unlinked EmailOTP records without touching verified User accounts.
    Requires `Authorization: Bearer <CRON_SECRET>` matching the CRON_SECRET env var.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def _handle_cleanup(self, request):
        expected = (os.getenv('CRON_SECRET') or '').strip()
        if not expected:
            return Response(
                {"detail": "CRON_SECRET is not configured on the server."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        auth_header = (request.headers.get('Authorization') or '').strip()
        prefix = 'Bearer '
        provided = auth_header[len(prefix):].strip() if auth_header.startswith(prefix) else ''
        if not provided or not hmac.compare_digest(provided, expected):
            return Response(
                {"detail": "Unauthorized cron request."},
                status=status.HTTP_403_FORBIDDEN,
            )

        deleted_pending, deleted_otps = PendingRegistration.cleanup_expired()
        return Response({
            "status": "ok",
            "deleted_pending_registrations": deleted_pending,
            "deleted_expired_otps": deleted_otps,
        }, status=status.HTTP_200_OK)

    def get(self, request):
        return self._handle_cleanup(request)

    def post(self, request):
        return self._handle_cleanup(request)


class GoogleAuthView(APIView):
    """
    Endpoint for Google OAuth sign-in.
    Validates official Google ID token, verifies email claim, and securely links or creates customer account.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        credential = serializer.validated_data['credential']
        google_payload = verify_google_id_token(credential)

        if not google_payload:
            return Response({
                "detail": "Invalid or expired Google OAuth credential. Please try again."
            }, status=status.HTTP_401_UNAUTHORIZED)

        phone_number = serializer.validated_data.get('phone_number', '')
        city = serializer.validated_data.get('city', '')
        area = serializer.validated_data.get('area', '')

        success, msg, data = handle_google_authentication(
            google_payload,
            phone_number=phone_number,
            city=city,
            area=area
        )

        if not success:
            return Response({"detail": msg}, status=status.HTTP_400_BAD_REQUEST)

        # If customer is new and missing phone or city, ask frontend to complete profile
        if data.get("needs_profile_completion"):
            return Response({
                "needs_profile_completion": True,
                "message": msg,
                "email": data.get("email"),
                "full_name": data.get("full_name"),
                "google_id": data.get("google_id")
            }, status=status.HTTP_200_OK)

        # Retrieve user profile
        user = User.objects.get(id=data['user_id'])
        return Response({
            "message": msg,
            "tokens": data['tokens'],
            "user": UserProfileSerializer(user).data
        }, status=status.HTTP_200_OK)


class RegisterPharmacyOwnerView(APIView):
    """
    Endpoint for Pharmacy Owners to register their account and submit
    their pharmacy details along with drug regulatory license documents.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = PharmacyOwnerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            pending = serializer.save()
            email_sent = getattr(pending, '_email_sent', True)
            email_msg = getattr(pending, '_email_message', '')
            cooldown = getattr(pending, '_cooldown_seconds', 60)
            p_data = pending.pharmacy_payload or {}
            return Response({
                "message": (
                    "Pharmacy registration initiated! Please verify your email with the 6-digit code we sent (valid for 5 minutes). Your pharmacy application will then be submitted for Super Admin review."
                    if email_sent
                    else f"Pharmacy registration saved temporarily, but we could not send the verification email yet. {email_msg}"
                ),
                "email": pending.email,
                "pending_token": str(pending.registration_token),
                "requires_otp": True,
                "email_sent": email_sent,
                "cooldown_seconds": cooldown,
                "pharmacy": {
                    "name": p_data.get('pharmacy_name'),
                    "license_number": p_data.get('license_number'),
                    "verification_status": PharmacyStatus.PENDING,
                    "city": p_data.get('pharmacy_city'),
                    "area": p_data.get('pharmacy_area'),
                },
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(APIView):
    """
    Retrieve or update the authenticated user's profile.
    """
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            user = serializer.save()
            AuditLog.log_action(
                action='USER_PROFILE_UPDATED',
                user=user,
                target_type='User',
                target_id=user.id,
                details={'updated_fields': list(request.data.keys())}
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SuperAdminOverviewView(APIView):
    """
    System Administration Endpoint: Platform-wide telemetry and overview statistics.
    Strictly restricted to designated Super Admin.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not request.user.is_superadmin:
            return Response({'detail': 'Access denied. Super Administrator credentials required.'}, status=status.HTTP_403_FORBIDDEN)

        total_pharmacies = Pharmacy.objects.count()
        approved_pharmacies = Pharmacy.objects.filter(verification_status=PharmacyStatus.APPROVED, is_active=True).count()
        pending_pharmacies = Pharmacy.objects.filter(verification_status=PharmacyStatus.PENDING).count()
        rejected_pharmacies = Pharmacy.objects.filter(verification_status=PharmacyStatus.REJECTED).count()
        suspended_pharmacies = Pharmacy.objects.filter(is_suspended=True).count()

        total_customers = User.objects.filter(role=UserRole.CUSTOMER).count()
        verified_customers = User.objects.filter(role=UserRole.CUSTOMER, is_email_verified=True).count()
        suspended_users = User.objects.filter(is_suspended=True).count()

        total_orders = Order.objects.count()
        completed_orders = Order.objects.filter(status='COMPLETED').count()
        phone_pending_orders = Order.objects.filter(status='PENDING_PHONE_CONFIRMATION').count()
        cancelled_orders = Order.objects.filter(status='CANCELLED').count()
        rejected_orders = Order.objects.filter(status='REJECTED').count()
        pending_issues_orders = cancelled_orders + rejected_orders
        gross_marketplace_volume = Order.objects.filter(status='COMPLETED').aggregate(total=Sum('total_amount'))['total'] or 0

        # Subscriptions Metrics
        from subscriptions.models import PharmacySubscription
        total_subs = PharmacySubscription.objects.count()
        active_subs = PharmacySubscription.objects.filter(status='ACTIVE').count()
        expired_subs = PharmacySubscription.objects.filter(status='EXPIRED').count()
        trial_subs = PharmacySubscription.objects.filter(status='TRIAL').count()

        return Response({
            "pharmacy_metrics": {
                "total": total_pharmacies,
                "approved": approved_pharmacies,
                "pending": pending_pharmacies,
                "rejected": rejected_pharmacies,
                "suspended": suspended_pharmacies,
            },
            "customer_metrics": {
                "total": total_customers,
                "verified": verified_customers,
                "suspended": suspended_users,
            },
            "order_metrics": {
                "total": total_orders,
                "completed": completed_orders,
                "pending_phone_confirmation": phone_pending_orders,
                "pending_issues": pending_issues_orders,
                "gross_gmv_pkr": float(gross_marketplace_volume),
            },
            "subscription_metrics": {
                "total": total_subs,
                "active": active_subs,
                "expired": expired_subs,
                "trial": trial_subs,
            }
        })


class SuperAdminCustomerListView(generics.ListAPIView):
    """
    List, search, and manage registered retail customer accounts.
    Allows Super Admin to audit verification and suspend/reactivate accounts.
    """
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if not self.request.user.is_superadmin:
            return User.objects.none()

        qs = User.objects.filter(role=UserRole.CUSTOMER)
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(username__icontains=search) |
                Q(email__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(phone_number__icontains=search) |
                Q(city__icontains=search)
            )

        status_filter = self.request.query_params.get('status')
        if status_filter == 'verified':
            qs = qs.filter(is_email_verified=True)
        elif status_filter == 'unverified':
            qs = qs.filter(is_email_verified=False)
        elif status_filter == 'suspended':
            qs = qs.filter(is_suspended=True)

        return qs.order_by('-created_at')


class SuperAdminCustomerActionView(APIView):
    """
    Suspend, reactivate, or update customer account status.
    Strictly restricted to Super Admin.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if not request.user.is_superadmin:
            return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

        customer = generics.get_object_or_404(User, id=pk, role=UserRole.CUSTOMER)
        action = request.data.get('action', '').upper()
        reason = request.data.get('reason', '')

        if action == 'SUSPEND':
            customer.is_suspended = True
            customer.suspension_reason = reason or "Suspended by Super Administrator due to suspicious activity."
            customer.save(update_fields=['is_suspended', 'suspension_reason'])
            AuditLog.log_action('CUSTOMER_SUSPENDED', user=request.user, target_type='User', target_id=customer.id, details={'reason': customer.suspension_reason})
            return Response({"message": f"Customer {customer.username} has been suspended."})

        elif action == 'REACTIVATE':
            customer.is_suspended = False
            customer.suspension_reason = ''
            customer.save(update_fields=['is_suspended', 'suspension_reason'])
            AuditLog.log_action('CUSTOMER_REACTIVATED', user=request.user, target_type='User', target_id=customer.id)
            return Response({"message": f"Customer {customer.username} has been reactivated."})

        elif action == 'VERIFY_MANUALLY':
            customer.is_email_verified = True
            customer.save(update_fields=['is_email_verified'])
            AuditLog.log_action('CUSTOMER_MANUAL_VERIFIED', user=request.user, target_type='User', target_id=customer.id)
            return Response({"message": f"Customer {customer.username} has been marked as verified."})

        return Response({"detail": f"Unknown action: {action}"}, status=status.HTTP_400_BAD_REQUEST)


class AuditLogListView(generics.ListAPIView):
    """
    Review platform or pharmacy audit logs.
    - Super Admin: sees platform-wide audit trail.
    - Pharmacy Admin: sees actions scoped strictly to their own pharmacy.
    """
    serializer_class = AuditLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_superadmin:
            qs = AuditLog.objects.all()
        elif user.is_pharmacy_owner and user.pharmacy:
            qs = AuditLog.objects.filter(pharmacy=user.pharmacy)
        else:
            return AuditLog.objects.none()

        action = self.request.query_params.get('action')
        if action:
            qs = qs.filter(action__iexact=action)

        return qs.select_related('user', 'pharmacy')[:100]


PASSWORD_RESET_COOLDOWN_SECONDS = 60


class PasswordResetRequestView(APIView):
    """
    Initiates password recovery via email for Customer or Pharmacy accounts.
    - Never reveals whether an email address exists.
    - Enforces a 60-second cooldown per email address.
    - Explicitly blocks Super Admin accounts from public recovery.
    - Uses Django's cryptographically secure, expiring, single-use token generator.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        clean_email = serializer.validated_data['email'].strip().lower()
        portal = serializer.validated_data.get('portal', 'customer')

        # Enforce 60-second cooldown per email
        cooldown_key = f"pwd_reset_cd:{clean_email}"
        if cache.get(cooldown_key):
            return Response({
                "detail": "Please wait 60 seconds before requesting another password reset email.",
                "cooldown_remaining": PASSWORD_RESET_COOLDOWN_SECONDS,
            }, status=status.HTTP_429_TOO_MANY_REQUESTS)

        cache.set(cooldown_key, True, timeout=PASSWORD_RESET_COOLDOWN_SECONDS)

        generic_response = {
            "message": "If an account with that email exists, we have sent a password reset link.",
            "cooldown_seconds": PASSWORD_RESET_COOLDOWN_SECONDS,
        }

        user = User.objects.filter(email__iexact=clean_email, is_active=True).first()
        if not user:
            return Response(generic_response, status=status.HTTP_200_OK)

        # Strict Super Admin protection: never allow public recovery for SUPERADMIN
        if user.is_superadmin or user.is_superuser:
            AuditLog.log_action(
                action='PASSWORD_RESET_BLOCKED_ADMIN',
                user=user,
                target_type='User',
                target_id=user.id,
                details={'portal': portal}
            )
            return Response(generic_response, status=status.HTTP_200_OK)

        # Enforce portal separation
        if portal == 'customer' and user.role != UserRole.CUSTOMER:
            return Response(generic_response, status=status.HTTP_200_OK)
        if portal == 'pharmacy' and user.role not in (UserRole.PHARMACY_OWNER, UserRole.PHARMACY_EMPLOYEE):
            return Response(generic_response, status=status.HTTP_200_OK)

        # Enforce staff password-change permission on self-service recovery
        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            if not user.employee_profile.can_change_password:
                AuditLog.log_action(
                    action='STAFF_PASSWORD_RESET_BLOCKED',
                    user=user,
                    pharmacy=user.pharmacy,
                    target_type='User',
                    target_id=user.id,
                )
                return Response(generic_response, status=status.HTTP_200_OK)

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
        if 'localhost' in frontend_url and request.get_host() and 'localhost' not in request.get_host() and '127.0.0.1' not in request.get_host():
            frontend_url = f"{request.scheme}://{request.get_host()}".rstrip('/')
        reset_url = f"{frontend_url}/reset-password?uid={uid}&token={token}"
        expiry_minutes = max(1, int(getattr(settings, 'PASSWORD_RESET_TIMEOUT', 1800)) // 60)

        sent, err_msg = send_password_reset_email(
            recipient_email=user.email,
            reset_url=reset_url,
            recipient_name=user.first_name or user.username,
            expiry_minutes=expiry_minutes,
        )

        AuditLog.log_action(
            action='PASSWORD_RESET_REQUESTED',
            user=user,
            target_type='User',
            target_id=user.id,
            details={'portal': portal, 'email_sent': sent}
        )

        if not sent:
            return Response({
                "detail": err_msg or "Unable to send password reset email right now. Please try again shortly."
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        return Response(generic_response, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    """
    Validates uid + single-use expiring token and updates the user's password.
    Explicitly blocks Super Admin accounts from public password reset.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        uid = serializer.validated_data['uid']
        token = serializer.validated_data['token']
        new_password = serializer.validated_data['new_password']

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"detail": "This password reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.is_superadmin or user.is_superuser:
            return Response(
                {"detail": "This password reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            if not user.employee_profile.can_change_password:
                return Response(
                    {"detail": "Self-service password changes are disabled for your staff account. Please ask your pharmacy owner."},
                    status=status.HTTP_403_FORBIDDEN
                )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"detail": "This password reset link is invalid, expired, or has already been used."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(new_password, user)
        except DjangoValidationError as exc:
            return Response({"new_password": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        if user.account_status == AccountStatus.PASSWORD_CHANGE_REQUIRED:
            user.account_status = AccountStatus.ACTIVE
        user.save()

        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            emp = user.employee_profile
            emp.must_change_password = False
            if emp.account_status == 'PASSWORD_CHANGE_REQUIRED':
                emp.account_status = 'ACTIVE'
            emp.save(update_fields=['must_change_password', 'account_status'])

        AuditLog.log_action(
            action='PASSWORD_RESET_COMPLETED',
            user=user,
            target_type='User',
            target_id=user.id,
            details={'role': user.role}
        )

        return Response({
            "message": "Your password has been updated. You can now sign in with your new password."
        }, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """
    Authenticated endpoint for users to change their own password.
    Enforces staff 'can_change_password' permission on the backend.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            if not user.employee_profile.can_change_password:
                return Response(
                    {"detail": "Password changes are disabled for your account by your pharmacy owner."},
                    status=status.HTTP_403_FORBIDDEN
                )

        serializer = ChangePasswordSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        if not user.check_password(serializer.validated_data['current_password']):
            return Response(
                {"current_password": ["Your current password is incorrect."]},
                status=status.HTTP_400_BAD_REQUEST
            )

        new_password = serializer.validated_data['new_password']
        try:
            validate_password(new_password, user)
        except DjangoValidationError as exc:
            return Response({"new_password": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        if user.account_status == AccountStatus.PASSWORD_CHANGE_REQUIRED:
            user.account_status = AccountStatus.ACTIVE
        user.save()

        if user.is_pharmacy_employee and hasattr(user, 'employee_profile'):
            emp = user.employee_profile
            emp.must_change_password = False
            if emp.account_status == 'PASSWORD_CHANGE_REQUIRED':
                emp.account_status = 'ACTIVE'
            emp.save(update_fields=['must_change_password', 'account_status'])

        AuditLog.log_action(
            action='USER_PASSWORD_CHANGED',
            user=user,
            pharmacy=user.pharmacy,
            target_type='User',
            target_id=user.id,
        )
        return Response({"message": "Your password has been updated successfully."}, status=status.HTTP_200_OK)


class OwnerAccountStatusView(APIView):
    """
    Pharmacy Owner Account Lifecycle Management:
    - ACTIVATE / REACTIVATE
    - DEACTIVATE (blocks login while preserving all records)
    - DELETE (safe archival preserving historical orders, sales, inventory, and financial records)
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        from django.utils import timezone as dj_timezone

        action = (request.data.get('action') or '').strip().upper()
        owner_id = request.data.get('owner_id')
        confirm = request.data.get('confirm', False)

        if request.user.is_superadmin and owner_id:
            target_user = User.objects.filter(pk=owner_id, role=UserRole.PHARMACY_OWNER).first()
            if not target_user:
                return Response({"detail": "Pharmacy owner account not found."}, status=status.HTTP_404_NOT_FOUND)
        elif request.user.is_pharmacy_owner:
            target_user = request.user
        else:
            return Response({"detail": "Only Pharmacy Owners or Administrators can manage owner account status."}, status=status.HTTP_403_FORBIDDEN)

        pharmacy = getattr(target_user, 'owned_pharmacy', None)

        if action in ('ACTIVATE', 'REACTIVATE'):
            if target_user.account_status == AccountStatus.DELETED and not request.user.is_superadmin:
                return Response({"detail": "Archived accounts require administrator review to restore."}, status=status.HTTP_403_FORBIDDEN)
            target_user.is_active = True
            target_user.account_status = AccountStatus.ACTIVE
            target_user.deleted_at = None
            target_user.save(update_fields=['is_active', 'account_status', 'deleted_at'])
            if pharmacy:
                pharmacy.is_active = True
                pharmacy.save(update_fields=['is_active'])
            AuditLog.log_action('OWNER_ACCOUNT_ACTIVATED', user=request.user, pharmacy=pharmacy, target_type='User', target_id=target_user.id)
            return Response({"message": "Pharmacy owner account is now active.", "account_status": target_user.account_status})

        elif action == 'DEACTIVATE':
            target_user.is_active = False
            target_user.account_status = AccountStatus.DEACTIVATED
            target_user.save(update_fields=['is_active', 'account_status'])
            if pharmacy:
                pharmacy.is_active = False
                pharmacy.save(update_fields=['is_active'])
            AuditLog.log_action('OWNER_ACCOUNT_DEACTIVATED', user=request.user, pharmacy=pharmacy, target_type='User', target_id=target_user.id)
            return Response({"message": "Pharmacy owner account has been deactivated.", "account_status": target_user.account_status})

        elif action == 'DELETE':
            if not confirm:
                return Response({"detail": "Please confirm account deletion before proceeding."}, status=status.HTTP_400_BAD_REQUEST)
            target_user.is_active = False
            target_user.account_status = AccountStatus.DELETED
            target_user.deleted_at = dj_timezone.now()
            target_user.save(update_fields=['is_active', 'account_status', 'deleted_at'])
            if pharmacy:
                pharmacy.is_active = False
                pharmacy.save(update_fields=['is_active'])
                # Also deactivate all staff under this archived pharmacy
                pharmacy.employees.update(is_active=False, account_status='DEACTIVATED')
            AuditLog.log_action('OWNER_ACCOUNT_ARCHIVED', user=request.user, pharmacy=pharmacy, target_type='User', target_id=target_user.id)
            return Response({
                "message": "Your owner account has been safely archived. Historical pharmacy orders, sales, and inventory records are preserved.",
                "account_status": target_user.account_status
            })

        return Response({"detail": "Invalid action. Use ACTIVATE, DEACTIVATE, REACTIVATE, or DELETE."}, status=status.HTTP_400_BAD_REQUEST)


class OwnerAccountReactivateView(APIView):
    """
    Allows a voluntarily deactivated Pharmacy Owner to reactivate their account
    by verifying their email/username and password.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        identifier = (request.data.get('email') or request.data.get('username') or '').strip()
        password = request.data.get('password') or ''
        if not identifier or not password:
            return Response({"detail": "Email and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(
            Q(email__iexact=identifier) | Q(username__iexact=identifier),
            role=UserRole.PHARMACY_OWNER
        ).first()

        if not user or not user.check_password(password):
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)

        if user.is_suspended or user.account_status == AccountStatus.DELETED:
            return Response({"detail": "This account cannot be self-reactivated. Please contact DispensaryCare support."}, status=status.HTTP_403_FORBIDDEN)

        user.is_active = True
        user.account_status = AccountStatus.ACTIVE
        user.save(update_fields=['is_active', 'account_status'])
        pharmacy = getattr(user, 'owned_pharmacy', None)
        if pharmacy:
            pharmacy.is_active = True
            pharmacy.save(update_fields=['is_active'])

        AuditLog.log_action('OWNER_ACCOUNT_SELF_REACTIVATED', user=user, pharmacy=pharmacy, target_type='User', target_id=user.id)
        return Response({"message": "Your pharmacy owner account has been reactivated. You can now sign in."}, status=status.HTTP_200_OK)


class ContactUsView(APIView):
    """
    Public Contact Us endpoint for enquiries, complaints, and suggestions.
    Includes validation, honeypot spam protection, IP rate-limiting, and SMTP delivery
    to dispensarycare@gmail.com with the submitter's email as Reply-To.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from django.core.cache import cache
        from django.core.exceptions import ValidationError as DjangoValidationError
        from django.core.mail import EmailMessage
        from django.core.validators import validate_email
        from django.utils import timezone

        data = request.data or {}

        # Honeypot spam trap
        if str(data.get('website') or '').strip():
            return Response(
                {"message": "Thank you for contacting DispensaryCare. Your message has been received."},
                status=status.HTTP_200_OK,
            )

        # Rate limiting by client IP (max 5 submissions per hour)
        forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR', '')
        client_ip = forwarded_for.split(',')[0].strip() if forwarded_for else (request.META.get('REMOTE_ADDR') or 'unknown')
        rate_key = f"dc_contact_rate:{client_ip}"
        attempts = cache.get(rate_key, 0)
        if attempts >= 5:
            return Response(
                {"detail": "Too many contact requests. Please wait a little while before sending another message."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        name = str(data.get('name') or '').strip()
        email = str(data.get('email') or '').strip()
        sender_type = str(data.get('sender_type') or '').strip().upper()
        subject = str(data.get('subject') or '').strip()[:150]
        message = str(data.get('message') or '').strip()[:3000]

        if not name or len(name) < 2:
            return Response({"detail": "Please enter your full name."}, status=status.HTTP_400_BAD_REQUEST)
        if len(name) > 120:
            return Response({"detail": "Name must be 120 characters or fewer."}, status=status.HTTP_400_BAD_REQUEST)

        if not email:
            return Response({"detail": "Please enter your email address."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_email(email)
        except DjangoValidationError:
            return Response({"detail": "Please enter a valid email address."}, status=status.HTTP_400_BAD_REQUEST)

        if sender_type not in ('CUSTOMER', 'PHARMACY'):
            return Response(
                {"detail": "Please select whether you are a Customer or a Pharmacy."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        sender_label = 'Customer' if sender_type == 'CUSTOMER' else 'Pharmacy'
        email_subject = f"[DispensaryCare Contact - {sender_label}] {subject or 'General Enquiry'}"
        email_body = (
            f"New Contact Form Submission on DispensaryCare\n"
            f"--------------------------------------------------\n"
            f"Name: {name}\n"
            f"Email: {email}\n"
            f"Sender Type: {sender_label}\n"
            f"Subject: {subject or 'General Enquiry'}\n"
            f"Submitted At (UTC): {timezone.now().isoformat()}\n\n"
            f"Message:\n"
            f"{message or '(No message body provided)'}\n"
        )

        try:
            mail = EmailMessage(
                subject=email_subject,
                body=email_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=['dispensarycare@gmail.com'],
                reply_to=[email],
            )
            mail.send(fail_silently=False)
        except Exception:
            return Response(
                {
                    "detail": (
                        "We could not deliver your message right now. "
                        "Please try again shortly or email dispensarycare@gmail.com directly."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        cache.set(rate_key, attempts + 1, timeout=3600)
        return Response(
            {
                "message": (
                    "Thank you for reaching out! Your message has been sent to the DispensaryCare team, "
                    "and we will reply to your email address shortly."
                )
            },
            status=status.HTTP_200_OK,
        )
