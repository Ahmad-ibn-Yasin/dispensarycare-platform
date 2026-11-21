from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.db.models import Count, Sum, Q
from accounts.models import UserRole, AuditLog
from accounts.serializers import (
    CustomTokenObtainPairSerializer,
    UserProfileSerializer,
    CustomerRegisterSerializer,
    PharmacyOwnerRegisterSerializer,
    VerifyOTPSerializer,
    ResendOTPSerializer,
    GoogleAuthSerializer,
    AuditLogSerializer
)
from accounts.otp_service import send_verification_otp, verify_customer_otp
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
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = CustomerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response({
                "message": "Registration initiated. A 6-digit verification code (OTP) has been sent to your email.",
                "email": user.email,
                "requires_otp": True,
                "user_id": user.id,
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VerifyOTPView(APIView):
    """
    Endpoint to verify customer email OTP.
    Activates verified status and returns JWT tokens upon success.
    """
    permission_classes = [permissions.AllowAny]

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

    def post(self, request):
        serializer = ResendOTPSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        purpose = serializer.validated_data.get('purpose', 'REGISTRATION')

        user = User.objects.filter(email__iexact=email).first()
        success, msg, cooldown = send_verification_otp(email, purpose=purpose, user=user)

        if not success:
            return Response({
                "detail": msg,
                "cooldown_remaining": cooldown
            }, status=status.HTTP_429_TOO_MANY_REQUESTS if cooldown > 0 else status.HTTP_400_BAD_REQUEST)

        return Response({
            "message": msg,
            "cooldown_seconds": cooldown
        }, status=status.HTTP_200_OK)


class GoogleAuthView(APIView):
    """
    Endpoint for Google OAuth sign-in.
    Validates official Google ID token, verifies email claim, and securely links or creates customer account.
    """
    permission_classes = [permissions.AllowAny]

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
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = PharmacyOwnerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            pharmacy = user.pharmacy
            return Response({
                "message": "Pharmacy registered successfully. Your application is under review by the Administrator.",
                "user": UserProfileSerializer(user).data,
                "pharmacy": {
                    "id": pharmacy.id,
                    "name": pharmacy.name,
                    "license_number": pharmacy.license_number,
                    "verification_status": pharmacy.verification_status,
                    "city": pharmacy.city,
                    "area": pharmacy.area,
                },
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                }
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
