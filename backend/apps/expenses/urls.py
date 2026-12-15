from django.urls import path
from . import views

urlpatterns = [
    path('', views.expenses_list_create, name='expenses-list-create'),
    path('<int:expense_id>/', views.expense_delete, name='expense-delete'),
]
