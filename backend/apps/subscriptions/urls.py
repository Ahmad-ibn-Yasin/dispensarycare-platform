from django.urls import path
from .views import (
    SubscriptionPlanListCreateView,
    SubscriptionPlanDetailView,
    MyPharmacySubscriptionView,
    SuperAdminSubscriptionListView
)

app_name = 'subscriptions'

urlpatterns = [
    path('plans/', SubscriptionPlanListCreateView.as_view(), name='plan_list_create'),
    path('plans/<int:pk>/', SubscriptionPlanDetailView.as_view(), name='plan_detail'),
    path('my-subscription/', MyPharmacySubscriptionView.as_view(), name='my_subscription'),
    path('admin/all/', SuperAdminSubscriptionListView.as_view(), name='admin_subscription_list'),
]
