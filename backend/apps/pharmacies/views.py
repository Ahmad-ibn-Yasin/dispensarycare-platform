import math
from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db.models import Q
from accounts.permissions import (
    IsSuperAdmin, 
    IsPharmacyOwner, 
    IsPharmacyStaff, 
    IsVerifiedPharmacy
)
from accounts.models import AuditLog
from .models import Pharmacy, PharmacyStatus, PharmacyEmployee, PharmacyRole
from .serializers import (
    PharmacyDetailSerializer,
    PharmacyPublicSerializer,
    PharmacyVerificationActionSerializer,
    PharmacyEmployeeSerializer,
    PharmacyRoleSerializer
)


def calculate_haversine_distance(lat1, lon1, lat2, lon2):
    """
    Calculate the great circle distance between two decimal coordinates in kilometers.
    Compatible with all SQL engines without requiring PostGIS extension.
    """
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return None
    try:
        lat1, lon1, lat2, lon2 = float(lat1), float(lon1), float(lat2), float(lon2)
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = (math.sin(dlat / 2) ** 2 +
             math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
             math.sin(dlon / 2) ** 2)
        c = 2 * math.asin(math.sqrt(a))
        return round(c * 6371.0, 2)
    except (ValueError, TypeError):
        return None


class MyPharmacyView(APIView):
    """
    Retrieve or update the authenticated user's pharmacy profile.
    Available to Pharmacy Owners and Employees (read-only for employees).
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyStaff]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        pharmacy = request.user.pharmacy
        if not pharmacy:
            return Response(
                {"error": "No pharmacy profile found for this user account."},
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = PharmacyDetailSerializer(pharmacy, context={'request': request})
        return Response(serializer.data)

    def patch(self, request):
        if not request.user.is_pharmacy_owner:
            return Response(
                {"error": "Only the Pharmacy Owner can update pharmacy business details."},
                status=status.HTTP_403_FORBIDDEN
            )
        pharmacy = request.user.pharmacy
        if not pharmacy:
            return Response(
                {"error": "No pharmacy found to update."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PharmacyDetailSerializer(
            pharmacy, 
            data=request.data, 
            partial=True, 
            context={'request': request}
        )
        if serializer.is_valid():
            # If re-uploading a rejected license, put back in PENDING status
            if 'license_document' in request.FILES and pharmacy.verification_status == PharmacyStatus.REJECTED:
                pharmacy.verification_status = PharmacyStatus.PENDING
                pharmacy.rejection_reason = None
            serializer.save()
            AuditLog.log_action(
                action='PHARMACY_PROFILE_UPDATED',
                user=request.user,
                pharmacy=pharmacy,
                target_type='Pharmacy',
                target_id=pharmacy.id,
                details={'updated_fields': list(request.data.keys())}
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PharmacyApplicationListView(APIView):
    """
    Super Admin endpoint to list all pharmacy registration applications.
    Filterable by status: ?status=PENDING | APPROVED | REJECTED
    """
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]

    def get(self, request):
        status_param = request.query_params.get('status')
        queryset = Pharmacy.objects.all().select_related('owner', 'verified_by')
        if status_param:
            queryset = queryset.filter(verification_status__iexact=status_param)

        serializer = PharmacyDetailSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data)


class PharmacyVerificationView(APIView):
    """
    Super Admin endpoint to approve, reject, suspend, or reactivate a pharmacy application.
    """
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]

    def post(self, request, pk):
        pharmacy = get_object_or_404(Pharmacy, pk=pk)
        serializer = PharmacyVerificationActionSerializer(data=request.data)
        if serializer.is_valid():
            action = serializer.validated_data['action']
            if action == 'APPROVE':
                pharmacy.verification_status = PharmacyStatus.APPROVED
                pharmacy.rejection_reason = None
                pharmacy.is_suspended = False
                pharmacy.verified_at = timezone.now()
                pharmacy.verified_by = request.user
                pharmacy.save()
                AuditLog.log_action('PHARMACY_APPROVED', user=request.user, pharmacy=pharmacy, target_type='Pharmacy', target_id=pharmacy.id)
                return Response({
                    "message": f"Pharmacy '{pharmacy.name}' has been successfully approved.",
                    "pharmacy": PharmacyDetailSerializer(pharmacy, context={'request': request}).data
                })
            elif action == 'REJECT':
                reason = serializer.validated_data.get('rejection_reason', 'License documentation does not meet requirements.')
                pharmacy.verification_status = PharmacyStatus.REJECTED
                pharmacy.rejection_reason = reason
                pharmacy.verified_at = timezone.now()
                pharmacy.verified_by = request.user
                pharmacy.save()
                AuditLog.log_action('PHARMACY_REJECTED', user=request.user, pharmacy=pharmacy, target_type='Pharmacy', target_id=pharmacy.id, details={'reason': reason})
                return Response({
                    "message": f"Pharmacy '{pharmacy.name}' application has been rejected.",
                    "pharmacy": PharmacyDetailSerializer(pharmacy, context={'request': request}).data
                })
            elif action == 'SUSPEND':
                reason = serializer.validated_data.get('rejection_reason', 'Suspended by platform administrator.')
                pharmacy.is_suspended = True
                pharmacy.suspension_reason = reason
                pharmacy.save(update_fields=['is_suspended', 'suspension_reason'])
                AuditLog.log_action('PHARMACY_SUSPENDED', user=request.user, pharmacy=pharmacy, target_type='Pharmacy', target_id=pharmacy.id, details={'reason': reason})
                return Response({
                    "message": f"Pharmacy '{pharmacy.name}' has been suspended.",
                    "pharmacy": PharmacyDetailSerializer(pharmacy, context={'request': request}).data
                })
            elif action == 'REACTIVATE':
                pharmacy.is_suspended = False
                pharmacy.suspension_reason = ''
                pharmacy.save(update_fields=['is_suspended', 'suspension_reason'])
                AuditLog.log_action('PHARMACY_REACTIVATED', user=request.user, pharmacy=pharmacy, target_type='Pharmacy', target_id=pharmacy.id)
                return Response({
                    "message": f"Pharmacy '{pharmacy.name}' has been reactivated.",
                    "pharmacy": PharmacyDetailSerializer(pharmacy, context={'request': request}).data
                })

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PharmacyRoleListCreateView(APIView):
    """
    Manage Pharmacy Roles & Permission Matrix.
    - GET: Returns system-predefined templates and pharmacy-specific custom roles.
    - POST: Allows Pharmacy Owner to create a custom role with tailored permissions.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def get(self, request):
        pharmacy = request.user.pharmacy
        # Return both system predefined templates (pharmacy is null) and pharmacy custom roles
        roles = PharmacyRole.objects.filter(Q(pharmacy=pharmacy) | Q(pharmacy__isnull=True)).order_by('id')
        return Response(PharmacyRoleSerializer(roles, many=True).data)

    def post(self, request):
        pharmacy = request.user.pharmacy
        serializer = PharmacyRoleSerializer(data=request.data)
        if serializer.is_valid():
            role = serializer.save(pharmacy=pharmacy, code='CUSTOM')
            AuditLog.log_action('ROLE_CREATED', user=request.user, pharmacy=pharmacy, target_type='PharmacyRole', target_id=role.id, details={'name': role.name})
            return Response(PharmacyRoleSerializer(role).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PharmacyRoleDetailView(APIView):
    """
    Inspect, update, or remove a pharmacy custom role.
    System templates (pharmacy=null) cannot be modified or deleted.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def get_role(self, pk, pharmacy):
        return get_object_or_404(PharmacyRole, pk=pk, pharmacy=pharmacy)

    def get(self, request, pk):
        role = get_object_or_404(PharmacyRole, Q(pk=pk) & (Q(pharmacy=request.user.pharmacy) | Q(pharmacy__isnull=True)))
        return Response(PharmacyRoleSerializer(role).data)

    def patch(self, request, pk):
        role = self.get_role(pk, request.user.pharmacy)
        serializer = PharmacyRoleSerializer(role, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            AuditLog.log_action('ROLE_UPDATED', user=request.user, pharmacy=request.user.pharmacy, target_type='PharmacyRole', target_id=role.id)
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        role = self.get_role(pk, request.user.pharmacy)
        role.delete()
        AuditLog.log_action('ROLE_DELETED', user=request.user, pharmacy=request.user.pharmacy, target_type='PharmacyRole', target_id=pk)
        return Response({"message": "Custom role removed successfully."}, status=status.HTTP_200_OK)


class PharmacyEmployeeListCreateView(APIView):
    """
    Allows a verified Pharmacy Owner to view their staff members
    and create new employee accounts with tailored roles and permissions.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner, IsVerifiedPharmacy]

    def get(self, request):
        pharmacy = request.user.pharmacy
        employees = PharmacyEmployee.objects.filter(pharmacy=pharmacy).select_related('user', 'role')
        serializer = PharmacyEmployeeSerializer(employees, many=True)
        return Response(serializer.data)

    def post(self, request):
        pharmacy = request.user.pharmacy
        serializer = PharmacyEmployeeSerializer(data=request.data, context={'pharmacy': pharmacy})
        if serializer.is_valid():
            employee = serializer.save()
            AuditLog.log_action(
                'EMPLOYEE_CREATED',
                user=request.user,
                pharmacy=pharmacy,
                target_type='PharmacyEmployee',
                target_id=employee.id,
                details={'username': employee.user.username, 'role': employee.role_name}
            )
            return Response(
                PharmacyEmployeeSerializer(employee).data, 
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PharmacyEmployeeDetailView(APIView):
    """
    Allows a Pharmacy Owner to inspect, modify permissions/role, reset password, or deactivate an employee.
    Enforces strict cross-pharmacy isolation (cannot edit employee of another pharmacy).
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def get_object(self, pk, pharmacy):
        return get_object_or_404(PharmacyEmployee, pk=pk, pharmacy=pharmacy)

    def get(self, request, pk):
        employee = self.get_object(pk, request.user.pharmacy)
        serializer = PharmacyEmployeeSerializer(employee)
        return Response(serializer.data)

    def patch(self, request, pk):
        employee = self.get_object(pk, request.user.pharmacy)
        serializer = PharmacyEmployeeSerializer(employee, data=request.data, partial=True, context={'pharmacy': request.user.pharmacy})
        if serializer.is_valid():
            serializer.save()
            AuditLog.log_action(
                'EMPLOYEE_UPDATED',
                user=request.user,
                pharmacy=request.user.pharmacy,
                target_type='PharmacyEmployee',
                target_id=employee.id,
                details={'updated_fields': list(request.data.keys())}
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        employee = self.get_object(pk, request.user.pharmacy)
        user = employee.user
        user.is_active = False
        user.save()
        employee.is_active = False
        employee.save()
        AuditLog.log_action('EMPLOYEE_DEACTIVATED', user=request.user, pharmacy=request.user.pharmacy, target_type='PharmacyEmployee', target_id=employee.id)
        return Response(
            {"message": f"Employee '{user.username}' deactivated successfully."},
            status=status.HTTP_200_OK
        )


class PublicPharmacyListView(APIView):
    """
    Public marketplace endpoint to browse verified active pharmacies with optional
    location-based distance sorting, area filter, and search.
    
    CRITICAL SECURITY INVARIANT:
    Unverified, pending, rejected, or suspended pharmacies are strictly excluded.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        city = request.query_params.get('city')
        area = request.query_params.get('area')
        search = request.query_params.get('search')
        lat_param = request.query_params.get('lat') or request.query_params.get('latitude')
        lng_param = request.query_params.get('lng') or request.query_params.get('longitude')
        radius_param = request.query_params.get('radius') or request.query_params.get('radius_km')

        # CRITICAL SECURITY INVARIANT: Only APPROVED, active, and non-suspended pharmacies are visible publicly
        queryset = Pharmacy.objects.filter(
            verification_status=PharmacyStatus.APPROVED,
            is_active=True,
            is_suspended=False
        )

        if city and city.strip().upper() != 'ALL':
            queryset = queryset.filter(city__iexact=city.strip())

        if area and area.strip().upper() != 'ALL':
            queryset = queryset.filter(area__icontains=area.strip())

        if search and search.strip():
            q = search.strip()
            queryset = queryset.filter(
                Q(name__icontains=q) | 
                Q(address__icontains=q) | 
                Q(city__icontains=q) |
                Q(area__icontains=q)
            )

        pharmacies = list(queryset)

        # Parse customer coordinates if provided
        user_lat = None
        user_lng = None
        if lat_param is not None and lng_param is not None:
            try:
                user_lat = float(lat_param)
                user_lng = float(lng_param)
            except (ValueError, TypeError):
                user_lat, user_lng = None, None

        radius = None
        if radius_param is not None:
            try:
                radius = float(radius_param)
            except (ValueError, TypeError):
                radius = None

        if user_lat is not None and user_lng is not None:
            for p in pharmacies:
                p.distance_km = calculate_haversine_distance(user_lat, user_lng, p.latitude, p.longitude)

            # Filter by radius if requested
            if radius is not None and radius > 0:
                pharmacies = [p for p in pharmacies if p.distance_km is not None and p.distance_km <= radius]

            # Sort by distance (closest first, then items with no coordinates)
            pharmacies.sort(key=lambda p: (p.distance_km is None, p.distance_km if p.distance_km is not None else 999999))
        else:
            for p in pharmacies:
                p.distance_km = None

        serializer = PharmacyPublicSerializer(pharmacies, many=True)
        return Response(serializer.data)
