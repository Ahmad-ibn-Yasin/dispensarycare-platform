from difflib import SequenceMatcher
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db import transaction
from django.db.models import Q
from .models import MedicineCategory, Medicine, MedicineBatch, StockMovement
from .serializers import (
    MedicineCategorySerializer, 
    MedicineSerializer, 
    PublicMedicineSerializer,
    MedicineBatchSerializer, 
    StockMovementSerializer
)
from pharmacies.models import Pharmacy, PharmacyEmployee
from pharmacies.views import calculate_haversine_distance


def get_user_pharmacy(user):
    """Helper to extract Pharmacy for an Owner or Employee."""
    if not user.is_authenticated:
        return None
    if user.role == 'PHARMACY_OWNER':
        try:
            return user.pharmacy
        except Pharmacy.DoesNotExist:
            return None
    if user.role == 'PHARMACY_EMPLOYEE':
        try:
            employee = PharmacyEmployee.objects.get(user=user)
            return employee.pharmacy
        except PharmacyEmployee.DoesNotExist:
            return None
    return None


class MedicineCategoryListView(generics.ListAPIView):
    """
    Public listing of therapeutic medicine categories.
    Available to unauthenticated guests and shoppers.
    """
    queryset = MedicineCategory.objects.all().order_by('name')
    serializer_class = MedicineCategorySerializer
    permission_classes = [permissions.AllowAny]


class PublicMedicineCatalogView(APIView):
    """
    Public Guest Marketplace Medicine Search & Price Comparison Engine.
    Enables unauthenticated guests to search medicines, view chemist price ranges,
    check availability, and compare stocking pharmacies in any city/area.
    
    STRICT SECURITY INVARIANT:
    Excludes all unverified, pending, rejected, or suspended pharmacies.
    Never exposes wholesale procurement prices.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        search = request.query_params.get('search', '').strip()
        category = request.query_params.get('category', '').strip()
        category_id = request.query_params.get('category_id')
        city = request.query_params.get('city', '').strip()
        area = request.query_params.get('area', '').strip()
        pharmacy_id = request.query_params.get('pharmacy_id')
        prescription = request.query_params.get('prescription')

        qs = Medicine.objects.filter(
            pharmacy__verification_status='APPROVED',
            pharmacy__is_active=True,
            pharmacy__is_suspended=False,
            is_active=True
        )

        if search:
            qs = qs.filter(
                Q(name__icontains=search) | 
                Q(generic_name__icontains=search) |
                Q(brand__icontains=search) |
                Q(description__icontains=search)
            )

        if category_id:
            qs = qs.filter(category_id=category_id)
        elif category and category.upper() != 'ALL':
            qs = qs.filter(category__name__iexact=category)

        if city and city.upper() != 'ALL':
            qs = qs.filter(pharmacy__city__iexact=city)

        if area and area.upper() != 'ALL':
            qs = qs.filter(pharmacy__area__icontains=area)

        if pharmacy_id:
            qs = qs.filter(pharmacy_id=pharmacy_id)

        if prescription in ['true', '1', 'True']:
            qs = qs.filter(is_prescription_required=True)
        elif prescription in ['false', '0', 'False']:
            qs = qs.filter(is_prescription_required=False)

        from django.utils import timezone
        today = timezone.localdate()
        all_medicines = list(qs.select_related('pharmacy', 'category').prefetch_related('batches'))
        medicines = [
            m for m in all_medicines
            if sum(b.available_stock for b in m.batches.all() if b.is_active and b.available_stock > 0 and b.expiry_date >= today) > 0
        ]

        lat_param = request.query_params.get('lat') or request.query_params.get('latitude')
        lng_param = request.query_params.get('lng') or request.query_params.get('longitude')
        user_lat = user_lng = None
        if lat_param is not None and lng_param is not None:
            try:
                user_lat = float(lat_param)
                user_lng = float(lng_param)
            except (ValueError, TypeError):
                user_lat = user_lng = None

        if user_lat is not None and user_lng is not None:
            for m in medicines:
                m.distance_km = calculate_haversine_distance(
                    user_lat, user_lng, m.pharmacy.latitude, m.pharmacy.longitude
                )
            medicines.sort(key=lambda m: (m.distance_km is None, m.distance_km if m.distance_km is not None else 999999))
        else:
            for m in medicines:
                m.distance_km = None

        serializer = PublicMedicineSerializer(medicines, many=True)
        return Response(serializer.data)


class MedicineSuggestionsView(APIView):
    """
    Smart Medicine Autocomplete & Typo Correction ('Did you mean?').
    Returns partial matches and high-confidence fuzzy corrections from active approved pharmacies.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        q = (request.query_params.get('q') or '').strip()
        if len(q) < 2:
            return Response({'suggestions': [], 'did_you_mean': []})

        q_lower = q.lower()
        rows = (
            Medicine.objects.filter(
                pharmacy__verification_status='APPROVED',
                pharmacy__is_active=True,
                pharmacy__is_suspended=False,
                is_active=True,
            )
            .values_list('name', 'generic_name', 'strength', 'brand')
            .distinct()
        )

        # Build deduplicated candidate labels & searchable terms
        exact_partial = []
        seen_names = set()
        candidates = []

        for name, generic, strength, brand in rows:
            label = f"{name} {strength}".strip() if strength else name
            key = name.strip().lower()
            if key not in seen_names:
                seen_names.add(key)
                candidates.append((name.strip(), label, (generic or '').strip(), (brand or '').strip()))

            haystack = ' '.join(filter(None, [name, generic, brand, strength])).lower()
            if q_lower in haystack and label not in exact_partial:
                exact_partial.append(label)

        # Sort prefix matches first
        exact_partial.sort(key=lambda s: (0 if s.lower().startswith(q_lower) else 1, len(s), s.lower()))
        suggestions = exact_partial[:8]

        did_you_mean = []
        if not suggestions and len(q_lower) >= 3:
            scored = []
            for base_name, label, generic, _brand in candidates:
                ratios = [
                    SequenceMatcher(None, q_lower, base_name.lower()).ratio(),
                ]
                if generic:
                    ratios.append(SequenceMatcher(None, q_lower, generic.lower()).ratio())
                best = max(ratios)
                if best >= 0.62:
                    scored.append((best, base_name))
            scored.sort(key=lambda x: (-x[0], x[1].lower()))
            for _score, base_name in scored:
                if base_name not in did_you_mean:
                    did_you_mean.append(base_name)
                if len(did_you_mean) >= 3:
                    break

        return Response({'suggestions': suggestions, 'did_you_mean': did_you_mean})


class MedicineListView(generics.ListCreateAPIView):
    """
    Authenticated & Tenant-Isolated Medicine Catalog for Pharmacy Dashboard.
    - Owner / Employee: Scoped strictly to their own pharmacy.
    """
    serializer_class = MedicineSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        pharmacy = get_user_pharmacy(user)

        if pharmacy:
            qs = Medicine.objects.filter(pharmacy=pharmacy)
        else:
            qs = Medicine.objects.filter(
                pharmacy__verification_status='APPROVED',
                pharmacy__is_active=True,
                pharmacy__is_suspended=False,
                is_active=True
            )

        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search) | 
                Q(generic_name__icontains=search) |
                Q(brand__icontains=search)
            )

        pharmacy_id = self.request.query_params.get('pharmacy_id')
        if pharmacy_id and not pharmacy:
            qs = qs.filter(pharmacy_id=pharmacy_id)

        city = self.request.query_params.get('city')
        if city and not pharmacy:
            qs = qs.filter(pharmacy__city__iexact=city)

        category_id = self.request.query_params.get('category_id')
        if category_id:
            qs = qs.filter(category_id=category_id)

        return qs.select_related('pharmacy', 'category').prefetch_related('batches')

    def perform_create(self, serializer):
        pharmacy = get_user_pharmacy(self.request.user)
        if not pharmacy:
            raise permissions.PermissionDenied("You must be associated with an active pharmacy to add medicines.")
        serializer.save(pharmacy=pharmacy)


class MedicineDetailView(generics.RetrieveUpdateDestroyAPIView):
    """View and edit a specific medicine."""
    serializer_class = MedicineSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        pharmacy = get_user_pharmacy(self.request.user)
        if not pharmacy:
            return Medicine.objects.none()
        return Medicine.objects.filter(pharmacy=pharmacy)


class BatchListView(generics.ListCreateAPIView):
    """
    List & Add Physical Batches (Stock Inward).
    Automatically logs a StockMovement audit record.
    """
    serializer_class = MedicineBatchSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        pharmacy = get_user_pharmacy(self.request.user)
        if not pharmacy:
            return MedicineBatch.objects.none()
        return MedicineBatch.objects.filter(medicine__pharmacy=pharmacy).select_related('medicine')

    def create(self, request, *args, **kwargs):
        pharmacy = get_user_pharmacy(request.user)
        if not pharmacy:
            return Response({'detail': 'No pharmacy found for your account.'}, status=status.HTTP_403_FORBIDDEN)

        medicine_id = request.data.get('medicine')
        try:
            medicine = Medicine.objects.get(id=medicine_id, pharmacy=pharmacy)
        except Medicine.DoesNotExist:
            return Response({'detail': 'Medicine not found in your pharmacy.'}, status=status.HTTP_404_NOT_FOUND)

        batch_number = request.data.get('batch_number')
        expiry_date = request.data.get('expiry_date')
        purchase_price = request.data.get('purchase_price')
        selling_price = request.data.get('selling_price')
        quantity = int(request.data.get('quantity', 0))

        if quantity <= 0:
            return Response({'detail': 'Inward quantity must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            batch, created = MedicineBatch.objects.get_or_create(
                medicine=medicine,
                batch_number=batch_number,
                defaults={
                    'expiry_date': expiry_date,
                    'purchase_price': purchase_price,
                    'selling_price': selling_price,
                    'total_stock': quantity,
                    'available_stock': quantity,
                    'reserved_stock': 0,
                    'sold_stock': 0,
                }
            )

            if not created:
                batch.total_stock += quantity
                batch.available_stock += quantity
                batch.purchase_price = purchase_price
                batch.selling_price = selling_price
                batch.expiry_date = expiry_date
                batch.save()

            StockMovement.objects.create(
                pharmacy=pharmacy,
                batch=batch,
                movement_type='PURCHASE_INWARD',
                quantity=quantity,
                balance_after=batch.available_stock,
                reference_id=request.data.get('invoice_number', 'INWARD-STOCK'),
                notes=request.data.get('notes', 'Manual Stock Inward'),
                performed_by=request.user
            )

            serializer = self.get_serializer(batch)
            return Response(serializer.data, status=status.HTTP_201_CREATED)


class StockMovementListView(generics.ListAPIView):
    """Audit log of all stock movements for the pharmacy."""
    serializer_class = StockMovementSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        pharmacy = get_user_pharmacy(self.request.user)
        if not pharmacy:
            return StockMovement.objects.none()
        return StockMovement.objects.filter(pharmacy=pharmacy).select_related('batch', 'batch__medicine', 'performed_by')
