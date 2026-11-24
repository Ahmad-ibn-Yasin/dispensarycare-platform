
import os
from urllib.parse import urlparse

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    from django.db import connection

    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT
                    current_database(),
                    current_user,
                    to_regclass('public.accounts_user')
            """)
            result = cursor.fetchone()

        return Response({
            "status": "online",
            "database": "connected",
            "database_name": result[0],
            "database_user": result[1],
            "accounts_user_table": str(result[2]),
            "database_host": settings.DATABASES['default'].get('HOST'),
        })

    except Exception as e:
        return Response({
            "status": "error",
            "database_error": str(e),
            "configured_database_host": settings.DATABASES['default'].get('HOST'),
            "configured_database_user": settings.DATABASES['default'].get('USER'),
        }, status=500)


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health_check, name='health-check'),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/auth/', include('accounts.urls')),
    path('api/pharmacies/', include('pharmacies.urls')),
    path('api/inventory/', include('inventory.urls')),
    path('api/suppliers-purchases/', include('suppliers_purchases.urls')),
    path('api/sales/', include('sales.urls')),
    path('api/expenses/', include('expenses.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/subscriptions/', include('subscriptions.urls')),
    path('api/reviews/', include('reviews.urls')),
    path('api/reports/', include('reports.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
