from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'role', 'phone_number', 'is_staff', 'is_active', 'created_at')
    list_filter = ('role', 'is_staff', 'is_active')
    search_fields = ('username', 'email', 'phone_number', 'first_name', 'last_name')
    fieldsets = UserAdmin.fieldsets + (
        ('DispensaryCare Profile', {
            'fields': ('role', 'phone_number', 'address', 'city', 'latitude', 'longitude', 'profile_picture')
        }),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('DispensaryCare Profile', {
            'fields': ('role', 'phone_number', 'address', 'city', 'latitude', 'longitude', 'profile_picture')
        }),
    )
