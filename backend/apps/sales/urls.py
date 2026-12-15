from django.urls import path
from . import views

urlpatterns = [
    path('bills/', views.bills_list_create, name='sales-bills'),
    path('bills/<int:bill_id>/', views.bill_detail_edit, name='sales-bill-edit'),
    path('print-queue/', views.print_queue_list_create, name='sales-print-queue'),
    path('print-queue/<int:queue_id>/', views.print_queue_item_action, name='sales-print-queue-action'),
    path('returns/', views.returns_list_create, name='sales-returns'),
    path('returns/<int:return_id>/inspect/', views.inspect_return, name='sales-return-inspect'),
]
