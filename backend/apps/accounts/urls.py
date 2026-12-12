from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.views import (
    CustomTokenObtainPairView,
    RegisterCustomerView,
    RegisterPharmacyOwnerView,
    UserProfileView,
    VerifyOTPView,
    ResendOTPView,
    UpdatePendingEmailView,
    CleanupExpiredRegistrationsCronView,
    GoogleAuthView,
    SuperAdminOverviewView,
    SuperAdminCustomerListView,
    SuperAdminCustomerActionView,
    AuditLogListView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
    ChangePasswordView,
    OwnerAccountStatusView,
    OwnerAccountReactivateView,
    ContactUsView,
)

app_name = 'accounts'

urlpatterns = [
    # JWT Authentication
    path('login/', CustomTokenObtainPairView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Registration & OTP Verification
    path('register/', RegisterCustomerView.as_view(), name='register_default'),
    path('register/customer/', RegisterCustomerView.as_view(), name='register_customer'),
    path('verify-otp/', VerifyOTPView.as_view(), name='verify_otp'),
    path('resend-otp/', ResendOTPView.as_view(), name='resend_otp'),
    path('register/update-email/', UpdatePendingEmailView.as_view(), name='update_pending_email'),
    path('cron/cleanup-expired-registrations/', CleanupExpiredRegistrationsCronView.as_view(), name='cron_cleanup_expired_registrations'),

    # Google OAuth
    path('google/', GoogleAuthView.as_view(), name='google_auth'),

    # Pharmacy Owner Registration
    path('register/pharmacy/', RegisterPharmacyOwnerView.as_view(), name='register_pharmacy'),

    # Profile Management
    path('profile/', UserProfileView.as_view(), name='profile'),

    # Password Recovery & Change (Customer & Pharmacy)
    path('password-reset/request/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),

    # Pharmacy Owner Account Lifecycle Management
    path('owner-account/status/', OwnerAccountStatusView.as_view(), name='owner_account_status'),
    path('owner-account/reactivate/', OwnerAccountReactivateView.as_view(), name='owner_account_reactivate'),

    # Public Contact Us
    path('contact/', ContactUsView.as_view(), name='contact_us'),

    # Super Admin Management Endpoints
    path('admin/overview/', SuperAdminOverviewView.as_view(), name='admin_overview'),
    path('admin/customers/', SuperAdminCustomerListView.as_view(), name='admin_customers'),
    path('admin/customers/<int:pk>/action/', SuperAdminCustomerActionView.as_view(), name='admin_customer_action'),
    path('audit-logs/', AuditLogListView.as_view(), name='audit_logs'),
]
