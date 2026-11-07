from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.utils import timezone
from django.shortcuts import get_object_or_404
from accounts.permissions import (
    IsSuperAdmin, 
    IsPharmacyOwner, 
    IsPharmacyStaff, 
    IsVerifiedPharmacy
)
from .models import Pharmacy, PharmacyStatus, PharmacyEmployee
from .serializers import (
    PharmacyDetailSerializer,
    PharmacyPublicSerializer,
    PharmacyVerificationActionSerializer,
    PharmacyEmployeeSerializer
)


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
    Super Admin endpoint to approve or reject a pharmacy application.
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
                pharmacy.verified_at = timezone.now()
                pharmacy.verified_by = request.user
                pharmacy.save()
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
                return Response({
                    "message": f"Pharmacy '{pharmacy.name}' application has been rejected.",
                    "pharmacy": PharmacyDetailSerializer(pharmacy, context={'request': request}).data
                })

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PharmacyEmployeeListCreateView(APIView):
    """
    Allows a verified Pharmacy Owner to view their staff members
    and create new employee accounts with tailored permissions.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner, IsVerifiedPharmacy]

    def get(self, request):
        # Strict tenant filter: only return employees of the requesting user's pharmacy
        pharmacy = request.user.pharmacy
        employees = PharmacyEmployee.objects.filter(pharmacy=pharmacy).select_related('user')
        serializer = PharmacyEmployeeSerializer(employees, many=True)
        return Response(serializer.data)

    def post(self, request):
        pharmacy = request.user.pharmacy
        serializer = PharmacyEmployeeSerializer(data=request.data, context={'pharmacy': pharmacy})
        if serializer.is_valid():
            employee = serializer.save()
            return Response(
                PharmacyEmployeeSerializer(employee).data, 
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PharmacyEmployeeDetailView(APIView):
    """
    Allows a Pharmacy Owner to inspect, modify permissions, or deactivate an employee.
    Enforces strict cross-pharmacy isolation (cannot edit employee of another pharmacy).
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def get_object(self, pk, pharmacy):
        # Enforce that employee belongs to the owner's pharmacy
        return get_object_or_404(PharmacyEmployee, pk=pk, pharmacy=pharmacy)

    def get(self, request, pk):
        employee = self.get_object(pk, request.user.pharmacy)
        serializer = PharmacyEmployeeSerializer(employee)
        return Response(serializer.data)

    def patch(self, request, pk):
        employee = self.get_object(pk, request.user.pharmacy)
        
        # Update permissions
        for field in ['can_manage_inventory', 'can_process_sales', 'can_view_reports', 'can_manage_orders', 'is_active']:
            if field in request.data:
                setattr(employee, field, request.data[field])
        employee.save()

        # Update linked user fields if provided
        user = employee.user
        if 'first_name' in request.data:
            user.first_name = request.data['first_name']
        if 'last_name' in request.data:
            user.last_name = request.data['last_name']
        if 'phone_number' in request.data:
            user.phone_number = request.data['phone_number']
        user.save()

        return Response(PharmacyEmployeeSerializer(employee).data)

    def delete(self, request, pk):
        employee = self.get_object(pk, request.user.pharmacy)
        # Deactivate user account and remove employee link
        user = employee.user
        user.is_active = False
        user.save()
        employee.is_active = False
        employee.save()
        return Response(
            {"message": f"Employee '{user.username}' deactivated successfully."},
            status=status.HTTP_200_OK
        )


class PublicPharmacyListView(APIView):
    """
    Public marketplace endpoint to browse verified active pharmacies.
    CRITICAL SECURITY INVARIANT:
    Unverified or rejected pharmacies are strictly excluded from this queryset.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        city = request.query_params.get('city')
        # Only APPROVED and active pharmacies are visible publicly
        queryset = Pharmacy.objects.filter(
            verification_status=PharmacyStatus.APPROVED,
            is_active=True
        )
        if city:
            queryset = queryset.filter(city__iexact=city)

        serializer = PharmacyPublicSerializer(queryset, many=True)
        return Response(serializer.data)
