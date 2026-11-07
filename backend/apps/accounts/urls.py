from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.views import (
    CustomTokenObtainPairView,
    RegisterCustomerView,
    RegisterPharmacyOwnerView,
    UserProfileView
)

app_name = 'accounts'

urlpatterns = [
    # JWT Authentication
    path('login/', CustomTokenObtainPairView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Registration endpoints
    path('register/', RegisterCustomerView.as_view(), name='register_default'),
    path('register/customer/', RegisterCustomerView.as_view(), name='register_customer'),
    path('register/pharmacy/', RegisterPharmacyOwnerView.as_view(), name='register_pharmacy'),

    # Profile
    path('profile/', UserProfileView.as_view(), name='profile'),
]
