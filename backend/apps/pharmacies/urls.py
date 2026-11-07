from django.urls import path
from pharmacies.views import (
    MyPharmacyView,
    PharmacyApplicationListView,
    PharmacyVerificationView,
    PharmacyEmployeeListCreateView,
    PharmacyEmployeeDetailView,
    PublicPharmacyListView,
)

app_name = 'pharmacies'

urlpatterns = [
    # Pharmacy Owner Store Operations
    path('my-pharmacy/', MyPharmacyView.as_view(), name='my_pharmacy'),

    # Super Admin Application Review & Approval
    path('applications/', PharmacyApplicationListView.as_view(), name='application_list'),
    path('<int:pk>/verify/', PharmacyVerificationView.as_view(), name='verify_pharmacy'),

    # Employee Management & RBAC
    path('employees/', PharmacyEmployeeListCreateView.as_view(), name='employee_list_create'),
    path('employees/<int:pk>/', PharmacyEmployeeDetailView.as_view(), name='employee_detail'),

    # Marketplace Discovery (Verified stores only)
    path('public/', PublicPharmacyListView.as_view(), name='public_pharmacies'),
    path('nearby/', PublicPharmacyListView.as_view(), name='nearby_pharmacies'),
]
