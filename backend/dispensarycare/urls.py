
import os

from django.contrib import admin
from django.http import HttpResponseRedirect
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
from accounts.views import ContactUsView


APP_VERSION = os.environ.get('DISPENSARYCARE_VERSION', '1.1.0')
LATEST_MOBILE_VERSION = os.environ.get('LATEST_MOBILE_VERSION', '1.1.0')
MIN_SUPPORTED_MOBILE_VERSION = os.environ.get('MIN_SUPPORTED_MOBILE_VERSION', '1.0.0')


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    from django.db import connection

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")

        return Response({
            "status": "online",
            "database": "connected",
            "version": APP_VERSION,
            "latest_mobile_version": LATEST_MOBILE_VERSION,
            "min_supported_mobile_version": MIN_SUPPORTED_MOBILE_VERSION,
        })

    except Exception:
        return Response({
            "status": "error",
            "database": "disconnected",
            "version": APP_VERSION,
        }, status=503)


DEFAULT_PUBLIC_APK_URL = (
    "https://expo.dev/artifacts/eas/w3U1tmWkl8QcpqZrqljlFD3Cbp1VL4oFPIKuStinfFo.apk"
)


def latest_apk_redirect(request):
    import requests
    from django.http import StreamingHttpResponse

    target_url = os.environ.get("LATEST_APK_URL", DEFAULT_PUBLIC_APK_URL)
    try:
        upstream = requests.get(target_url, stream=True, timeout=30, allow_redirects=True)
        upstream.raise_for_status()
        response = StreamingHttpResponse(
            upstream.iter_content(chunk_size=8192),
            content_type="application/vnd.android.package-archive",
        )
        if "Content-Length" in upstream.headers:
            response["Content-Length"] = upstream.headers["Content-Length"]
        response["Content-Disposition"] = 'attachment; filename="DispensaryCare.apk"'
        return response
    except Exception:
        response = HttpResponseRedirect(target_url)
        response["Content-Disposition"] = 'attachment; filename="DispensaryCare.apk"'
        return response


urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/health/', health_check, name='health-check'),
    path('api/app/latest-apk/', latest_apk_redirect, name='latest-apk'),
    path('api/contact/', ContactUsView.as_view(), name='public-contact'),

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path(
        'api/docs/',
        SpectacularSwaggerView.as_view(url_name='schema'),
        name='swagger-ui'
    ),
    path(
        'api/redoc/',
        SpectacularRedocView.as_view(url_name='schema'),
        name='redoc'
    ),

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
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
    urlpatterns += static(
        settings.STATIC_URL,
        document_root=settings.STATIC_ROOT
    )
