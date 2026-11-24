from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """
    Health check endpoint verifying API service availability and database connectivity.
    """
    from django.db import connection
    db_details = None
    db_status = "ok"
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
            SELECT
                current_database(),
                current_schema(),
                current_user,
                current_setting('search_path'),
                to_regclass('public.accounts_user'),
                to_regclass('accounts_user')
        """)
        db_details = cursor.fetchone()
            
    except Exception as e:
        db_status = f"error: {str(e)}"

    return Response({
        "status": "online",
        "service": "DispensaryCare API",
        "version": "1.0.0",
        "database": db_status,
        "database_details": db_details,
        "database_engine": settings.DATABASES['default']['ENGINE'],
        "tagline": "Your Medicine, Your Pharmacy, One Platform."
    })


urlpatterns = [
    path('admin/', admin.site.urls),

    # Health check
    path('api/health/', health_check, name='health-check'),

    # OpenAPI Schema & Interactive Documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # Modular App Endpoints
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
