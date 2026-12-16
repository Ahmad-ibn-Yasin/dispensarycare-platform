import math
from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db.models import Q
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
import secrets
import string
from accounts.permissions import (
    IsSuperAdmin, 
    IsPharmacyOwner, 
    IsPharmacyStaff, 
    IsVerifiedPharmacy
)
from accounts.models import AuditLog, AccountStatus
from accounts.email_service import send_staff_onboarding_email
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
        employees = PharmacyEmployee.objects.filter(pharmacy=pharmacy).exclude(account_status='DELETED').select_related('user', 'role')
        serializer = PharmacyEmployeeSerializer(employees, many=True)
        return Response(serializer.data)

    def post(self, request):
        pharmacy = request.user.pharmacy
        serializer = PharmacyEmployeeSerializer(data=request.data, context={'pharmacy': pharmacy})
        if serializer.is_valid():
            employee = serializer.save()
            staff_user = employee.user
            temp_password = getattr(employee, '_transient_temp_password', None)

            frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
            if 'localhost' in frontend_url and request.get_host() and 'localhost' not in request.get_host() and '127.0.0.1' not in request.get_host():
                frontend_url = f"{request.scheme}://{request.get_host()}".rstrip('/')
            login_url = frontend_url
            setup_url = None
            if employee.can_change_password:
                uid = urlsafe_base64_encode(force_bytes(staff_user.pk))
                token = default_token_generator.make_token(staff_user)
                setup_url = f"{frontend_url}/reset-password?uid={uid}&token={token}"

            email_sent, email_msg = send_staff_onboarding_email(
                recipient_email=staff_user.email,
                staff_name=staff_user.first_name or staff_user.email,
                pharmacy_name=pharmacy.name,
                login_url=login_url,
                setup_url=setup_url,
                can_change_password=employee.can_change_password,
            )

            AuditLog.log_action(
                'EMPLOYEE_CREATED',
                user=request.user,
                pharmacy=pharmacy,
                target_type='PharmacyEmployee',
                target_id=employee.id,
                details={'email': staff_user.email, 'role': employee.role_name, 'email_sent': email_sent}
            )
            res_data = PharmacyEmployeeSerializer(employee).data
            res_data['temporary_password'] = temp_password
            res_data['onboarding_email_sent'] = email_sent
            if not email_sent:
                res_data['onboarding_email_message'] = email_msg
            return Response(res_data, status=status.HTTP_201_CREATED)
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
        from django.db import transaction
        employee = self.get_object(pk, request.user.pharmacy)
        user = employee.user
        deleted_email = user.email
        with transaction.atomic():
            AuditLog.log_action(
                'EMPLOYEE_DELETED',
                user=request.user,
                pharmacy=request.user.pharmacy,
                target_type='PharmacyEmployee',
                target_id=employee.id,
                details={'deleted_email': deleted_email},
            )
            employee.delete()
            user.delete()
        return Response(
            {"message": f"Employee '{deleted_email}' permanently deleted and email released."},
            status=status.HTTP_200_OK
        )


class PharmacyEmployeeStatusView(APIView):
    """
    Allows a Pharmacy Owner to Activate, Deactivate, Reactivate, or safely Delete/Archive
    a staff account while preserving all historical sales, orders, and audit records.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def post(self, request, pk):
        employee = get_object_or_404(PharmacyEmployee, pk=pk, pharmacy=request.user.pharmacy)
        user = employee.user
        action = (request.data.get('action') or '').strip().upper()

        if action in ('ACTIVATE', 'REACTIVATE'):
            if employee.account_status == 'DELETED':
                return Response({"detail": "Archived staff accounts cannot be reactivated."}, status=status.HTTP_400_BAD_REQUEST)
            user.is_active = True
            user.account_status = AccountStatus.PASSWORD_CHANGE_REQUIRED if employee.must_change_password else AccountStatus.ACTIVE
            user.save(update_fields=['is_active', 'account_status'])
            employee.is_active = True
            employee.account_status = 'PASSWORD_CHANGE_REQUIRED' if employee.must_change_password else 'ACTIVE'
            employee.save(update_fields=['is_active', 'account_status'])
            AuditLog.log_action('EMPLOYEE_ACTIVATED', user=request.user, pharmacy=request.user.pharmacy, target_type='PharmacyEmployee', target_id=employee.id)
            return Response({"message": f"Staff account for '{user.email}' is now active.", "employee": PharmacyEmployeeSerializer(employee).data})

        elif action == 'DEACTIVATE':
            user.is_active = False
            user.account_status = AccountStatus.DEACTIVATED
            user.save(update_fields=['is_active', 'account_status'])
            employee.is_active = False
            employee.account_status = 'DEACTIVATED'
            employee.save(update_fields=['is_active', 'account_status'])
            AuditLog.log_action('EMPLOYEE_DEACTIVATED', user=request.user, pharmacy=request.user.pharmacy, target_type='PharmacyEmployee', target_id=employee.id)
            return Response({"message": f"Staff account for '{user.email}' has been deactivated.", "employee": PharmacyEmployeeSerializer(employee).data})

        elif action == 'DELETE':
            if not request.data.get('confirm', False):
                return Response({"detail": "Please confirm staff account deletion."}, status=status.HTTP_400_BAD_REQUEST)
            now = timezone.now()
            user.is_active = False
            user.account_status = AccountStatus.DELETED
            user.deleted_at = now
            user.save(update_fields=['is_active', 'account_status', 'deleted_at'])
            employee.is_active = False
            employee.account_status = 'DELETED'
            employee.deleted_at = now
            employee.save(update_fields=['is_active', 'account_status', 'deleted_at'])
            AuditLog.log_action('EMPLOYEE_ARCHIVED', user=request.user, pharmacy=request.user.pharmacy, target_type='PharmacyEmployee', target_id=employee.id)
            return Response({"message": f"Staff account for '{user.email}' has been safely archived."})

        return Response({"detail": "Invalid action. Use ACTIVATE, DEACTIVATE, REACTIVATE, or DELETE."}, status=status.HTTP_400_BAD_REQUEST)


class PharmacyEmployeeResetPasswordView(APIView):
    """
    Allows a Pharmacy Owner to securely reset a staff member's credentials.
    Generates a fresh random temporary password (never retrieves existing password)
    and sends a secure password-setup link / instructions email.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def post(self, request, pk):
        employee = get_object_or_404(PharmacyEmployee, pk=pk, pharmacy=request.user.pharmacy)
        staff_user = employee.user

        if employee.account_status == 'DELETED':
            return Response({"detail": "Cannot reset password for an archived staff account."}, status=status.HTTP_400_BAD_REQUEST)

        custom_temp = (request.data.get('temporary_password') or '').strip()
        if custom_temp:
            if len(custom_temp) < 8:
                return Response({"detail": "Temporary password must be at least 8 characters."}, status=status.HTTP_400_BAD_REQUEST)
            temp_password = custom_temp
        else:
            alphabet = string.ascii_letters + string.digits + '!@#$%'
            temp_password = ''.join(secrets.choice(alphabet) for _ in range(12))

        staff_user.set_password(temp_password)
        if employee.can_change_password:
            staff_user.account_status = AccountStatus.PASSWORD_CHANGE_REQUIRED
            employee.must_change_password = True
            employee.account_status = 'PASSWORD_CHANGE_REQUIRED'
        else:
            staff_user.account_status = AccountStatus.ACTIVE
            employee.must_change_password = False
            employee.account_status = 'ACTIVE'
        staff_user.save(update_fields=['password', 'account_status'])
        employee.save(update_fields=['must_change_password', 'account_status'])

        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
        if 'localhost' in frontend_url and request.get_host() and 'localhost' not in request.get_host() and '127.0.0.1' not in request.get_host():
            frontend_url = f"{request.scheme}://{request.get_host()}".rstrip('/')
        setup_url = None
        if employee.can_change_password:
            uid = urlsafe_base64_encode(force_bytes(staff_user.pk))
            token = default_token_generator.make_token(staff_user)
            setup_url = f"{frontend_url}/reset-password?uid={uid}&token={token}"

        email_sent, email_msg = send_staff_onboarding_email(
            recipient_email=staff_user.email,
            staff_name=staff_user.first_name or staff_user.email,
            pharmacy_name=request.user.pharmacy.name,
            login_url=frontend_url,
            setup_url=setup_url,
            temporary_password_note="Your pharmacy owner initiated a password reset. Use your new temporary password or the setup link above to sign in.",
            can_change_password=employee.can_change_password,
        )

        AuditLog.log_action(
            'EMPLOYEE_PASSWORD_RESET',
            user=request.user,
            pharmacy=request.user.pharmacy,
            target_type='PharmacyEmployee',
            target_id=employee.id,
            details={'email_sent': email_sent, 'can_change_password': employee.can_change_password}
        )

        return Response({
            "message": f"Credentials reset for {staff_user.email}.",
            "temporary_password": temp_password,
            "email_sent": email_sent,
            "email_message": email_msg,
            "employee": PharmacyEmployeeSerializer(employee).data,
        }, status=status.HTTP_200_OK)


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
