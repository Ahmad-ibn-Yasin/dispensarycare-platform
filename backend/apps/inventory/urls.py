from django.urls import path
from .views import MedicineListView, MedicineDetailView, BatchListView, StockMovementListView

app_name = 'inventory'

urlpatterns = [
    path('medicines/', MedicineListView.as_view(), name='medicine-list'),
    path('medicines/<int:pk>/', MedicineDetailView.as_view(), name='medicine-detail'),
    path('batches/', BatchListView.as_view(), name='batch-list'),
    path('movements/', StockMovementListView.as_view(), name='movement-list'),
]
