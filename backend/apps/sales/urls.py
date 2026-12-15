from django.urls import path
from . import views

urlpatterns = [
    path('bills/', views.bills_list_create, name='sales-bills'),
    path('returns/', views.returns_list_create, name='sales-returns'),
    path('returns/<int:return_id>/inspect/', views.inspect_return, name='sales-return-inspect'),
]
