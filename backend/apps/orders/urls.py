from django.urls import path
from .views import (
    OrderCreateView,
    CustomerOrderListView,
    PharmacyOrderListView,
    OrderDetailView,
    OrderActionView,
    RecordCallOutcomeView
)

app_name = 'orders'

urlpatterns = [
    path('', OrderCreateView.as_view(), name='order-create'),
    path('my-orders/', CustomerOrderListView.as_view(), name='customer-orders'),
    path('pharmacy-orders/', PharmacyOrderListView.as_view(), name='pharmacy-orders'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    path('<int:pk>/action/', OrderActionView.as_view(), name='order-action'),
    path('<int:pk>/record-call/', RecordCallOutcomeView.as_view(), name='order-record-call'),
]
