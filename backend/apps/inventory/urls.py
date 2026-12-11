from django.urls import path
from .views import (
    MedicineCategoryListView,
    PublicMedicineCatalogView,
    MedicineSuggestionsView,
    MedicineListView,
    MedicineDetailView,
    BatchListView,
    StockMovementListView
)

app_name = 'inventory'

urlpatterns = [
    # Public Guest Marketplace Endpoints
    path('categories/', MedicineCategoryListView.as_view(), name='public-categories'),
    path('public-medicines/', PublicMedicineCatalogView.as_view(), name='public-medicines'),
    path('suggestions/', MedicineSuggestionsView.as_view(), name='medicine-suggestions'),

    # Pharmacy Dashboard Management Endpoints
    path('medicines/', MedicineListView.as_view(), name='medicine-list'),
    path('medicines/<int:pk>/', MedicineDetailView.as_view(), name='medicine-detail'),
    path('batches/', BatchListView.as_view(), name='batch-list'),
    path('movements/', StockMovementListView.as_view(), name='movement-list'),
]
