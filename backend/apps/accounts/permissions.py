from rest_framework import permissions
from accounts.models import UserRole


class IsSuperAdmin(permissions.BasePermission):
    """
    Allows access only to Super Admins (platform administrators).
    """
    message = "Only Super Administrators can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_superadmin)


class IsPharmacyOwner(permissions.BasePermission):
    """
    Allows access only to Pharmacy Owners.
    """
    message = "Only registered Pharmacy Owners can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_pharmacy_owner)


class IsPharmacyEmployee(permissions.BasePermission):
    """
    Allows access only to authorized Pharmacy Employees.
    """
    message = "Only authorized Pharmacy Employees can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_pharmacy_employee)


class IsPharmacyStaff(permissions.BasePermission):
    """
    Allows access to both Pharmacy Owners and Pharmacy Employees.
    """
    message = "Only Pharmacy Staff (Owner or Employee) can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.is_pharmacy_owner or request.user.is_pharmacy_employee)
        )


class IsVerifiedPharmacy(permissions.BasePermission):
    """
    Ensures that the pharmacy associated with the user is verified and approved by the Super Admin.
    """
    message = "Your pharmacy application is either pending approval or has been rejected by the administrator."

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        
        pharmacy = request.user.pharmacy
        return bool(pharmacy and pharmacy.is_verified and pharmacy.is_active)


class IsCustomer(permissions.BasePermission):
    """
    Allows access only to registered retail Customers.
    """
    message = "Only registered customers can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_customer)


class RequiresEmployeePermission:
    """
    Factory for checking specific granular employee permission flags.
    If the requesting user is the Pharmacy Owner, permission is granted automatically.
    If the user is an employee, the corresponding boolean flag on PharmacyEmployee is checked.
    """
    def __init__(self, permission_field: str):
        self.permission_field = permission_field

    def __call__(self):
        permission_field = self.permission_field

        class PermissionClass(permissions.BasePermission):
            message = f"You do not have the required permission: {permission_field}"

            def has_permission(self, request, view):
                if not (request.user and request.user.is_authenticated):
                    return False
                
                # Pharmacy Owner has full access to their pharmacy
                if request.user.is_pharmacy_owner:
                    return True

                # Employee permission check
                if request.user.is_pharmacy_employee and hasattr(request.user, 'employee_profile'):
                    profile = request.user.employee_profile
                    return bool(getattr(profile, permission_field, False))

                return False

        return PermissionClass


class IsTenantObject(permissions.BasePermission):
    """
    Object-level permission enforcing that the record belongs exclusively 
    to the authenticated user's pharmacy.
    """
    message = "Access denied: You cannot view or modify records belonging to another pharmacy."

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated):
            return False

        # Super Admin can inspect records across platform
        if user.is_superadmin:
            return True

        user_pharmacy = user.pharmacy
        if not user_pharmacy:
            return False

        # If obj is a Pharmacy instance
        if hasattr(obj, 'owner'):
            return obj.id == user_pharmacy.id

        # If obj has a foreign key to Pharmacy
        if hasattr(obj, 'pharmacy'):
            return obj.pharmacy_id == user_pharmacy.id

        return False
