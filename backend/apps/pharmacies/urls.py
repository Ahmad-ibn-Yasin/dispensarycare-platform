from django.urls import path
from pharmacies.views import (
    MyPharmacyView,
    PharmacyApplicationListView,
    PharmacyVerificationView,
    PharmacyEmployeeListCreateView,
    PharmacyEmployeeDetailView,
    PharmacyEmployeeStatusView,
    PharmacyEmployeeResetPasswordView,
    PharmacyRoleListCreateView,
    PharmacyRoleDetailView,
    PublicPharmacyListView,
)

app_name = 'pharmacies'

urlpatterns = [
    # Pharmacy Owner Store Operations
    path('my-pharmacy/', MyPharmacyView.as_view(), name='my_pharmacy'),

    # Super Admin Application Review & Approval
    path('applications/', PharmacyApplicationListView.as_view(), name='application_list'),
    path('<int:pk>/verify/', PharmacyVerificationView.as_view(), name='verify_pharmacy'),

    # Employee Management & RBAC Subaccounts
    path('employees/', PharmacyEmployeeListCreateView.as_view(), name='employee_list_create'),
    path('employees/<int:pk>/', PharmacyEmployeeDetailView.as_view(), name='employee_detail'),
    path('employees/<int:pk>/status/', PharmacyEmployeeStatusView.as_view(), name='employee_status'),
    path('employees/<int:pk>/reset-password/', PharmacyEmployeeResetPasswordView.as_view(), name='employee_reset_password'),

    # Custom Role & Permission Matrix
    path('roles/', PharmacyRoleListCreateView.as_view(), name='role_list_create'),
    path('roles/<int:pk>/', PharmacyRoleDetailView.as_view(), name='role_detail'),

    # Marketplace Discovery (Verified stores only)
    path('public/', PublicPharmacyListView.as_view(), name='public_pharmacies'),
    path('nearby/', PublicPharmacyListView.as_view(), name='nearby_pharmacies'),
]
