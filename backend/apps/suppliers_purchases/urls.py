from django.urls import path
from . import views

urlpatterns = [
    path('suppliers/', views.suppliers_list_create, name='suppliers-list-create'),
    path('suppliers/<int:supplier_id>/', views.supplier_delete, name='supplier-delete'),
    path('purchases/', views.purchases_list_create, name='purchases-list-create'),
]
