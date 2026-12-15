from django.urls import path
from . import views

urlpatterns = [
    path('overview/', views.overview_analytics, name='reports-overview'),
    path('export/', views.export_report_csv, name='reports-export'),
]
