from django.contrib import admin
from .models import Pharmacy, PharmacyEmployee


@admin.register(Pharmacy)
class PharmacyAdmin(admin.ModelAdmin):
    list_display = ('name', 'city', 'license_number', 'verification_status', 'is_active', 'owner', 'created_at')
    list_filter = ('verification_status', 'is_active', 'city')
    search_fields = ('name', 'license_number', 'city', 'owner__username', 'phone_number')
    readonly_fields = ('created_at', 'updated_at', 'verified_at', 'verified_by')


@admin.register(PharmacyEmployee)
class PharmacyEmployeeAdmin(admin.ModelAdmin):
    list_display = ('user', 'pharmacy', 'can_manage_inventory', 'can_process_sales', 'can_view_reports', 'can_manage_orders', 'is_active')
    list_filter = ('pharmacy', 'can_view_reports', 'can_manage_inventory', 'can_process_sales', 'can_manage_orders', 'is_active')
    search_fields = ('user__username', 'user__email', 'pharmacy__name')
