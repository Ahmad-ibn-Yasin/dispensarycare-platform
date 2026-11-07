from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from accounts.models import UserRole
from pharmacies.models import Pharmacy, PharmacyStatus, PharmacyEmployee

User = get_user_model()


class Command(BaseCommand):
    help = 'Seeds initial demonstration accounts and pharmacies for testing and university evaluation.'

    def handle(self, *args, **kwargs):
        self.stdout.write("Seeding DispensaryCare Phase 2 demo data...")

        # 1. Super Admin
        super_admin, created = User.objects.get_or_create(
            username='super_admin',
            defaults={
                'email': 'admin@dispensarycare.com',
                'role': UserRole.SUPERADMIN,
                'first_name': 'Platform',
                'last_name': 'Administrator',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        super_admin.set_password('AdminPass123!')
        super_admin.role = UserRole.SUPERADMIN
        super_admin.is_staff = True
        super_admin.is_superuser = True
        super_admin.save()
        self.stdout.write(self.style.SUCCESS("[OK] Super Admin: super_admin / AdminPass123!"))

        # 2. Approved Pharmacy Owner (Shaheen Chemist)
        owner_b, created = User.objects.get_or_create(
            username='owner_b',
            defaults={
                'email': 'owner_b@shaheen.com',
                'role': UserRole.PHARMACY_OWNER,
                'first_name': 'Dr. Tariq',
                'last_name': 'Shaheen',
                'phone_number': '+923005555555',
                'city': 'Mianwali',
                'address': 'Main Hospital Road',
            }
        )
        owner_b.set_password('OwnerPass123!')
        owner_b.role = UserRole.PHARMACY_OWNER
        owner_b.save()

        pharmacy_b, p_created = Pharmacy.objects.get_or_create(
            owner=owner_b,
            defaults={
                'name': 'Shaheen Chemist',
                'license_number': 'DL-MIANWALI-2026-001',
                'phone_number': '+923005555555',
                'email': 'contact@shaheen.com',
                'address': 'Main Hospital Road, Opposite DHQ Hospital',
                'city': 'Mianwali',
                'latitude': 32.5854,
                'longitude': 71.5436,
                'opening_time': '08:00:00',
                'closing_time': '23:30:00',
                'verification_status': PharmacyStatus.APPROVED,
                'verified_at': timezone.now(),
                'verified_by': super_admin,
            }
        )
        if not p_created:
            pharmacy_b.verification_status = PharmacyStatus.APPROVED
            pharmacy_b.verified_by = super_admin
            pharmacy_b.save()
        self.stdout.write(self.style.SUCCESS("[OK] Approved Pharmacy Owner: owner_b / OwnerPass123! (Shaheen Chemist)"))

        # 3. Pending Pharmacy Owner (Al-Rehman Pharmacy)
        owner_a, created = User.objects.get_or_create(
            username='owner_a',
            defaults={
                'email': 'owner_a@alrehman.com',
                'role': UserRole.PHARMACY_OWNER,
                'first_name': 'Rehman',
                'last_name': 'Ali',
                'phone_number': '+923004444444',
                'city': 'Mianwali',
                'address': 'Kachehri Bazar',
            }
        )
        owner_a.set_password('OwnerPass123!')
        owner_a.role = UserRole.PHARMACY_OWNER
        owner_a.save()

        pharmacy_a, p_created = Pharmacy.objects.get_or_create(
            owner=owner_a,
            defaults={
                'name': 'Al-Rehman Medicose',
                'license_number': 'DL-MIANWALI-2026-002',
                'phone_number': '+923004444444',
                'email': 'info@alrehman.com',
                'address': 'Shop 4, Kachehri Road',
                'city': 'Mianwali',
                'latitude': 32.5812,
                'longitude': 71.5398,
                'opening_time': '09:00:00',
                'closing_time': '22:00:00',
                'verification_status': PharmacyStatus.PENDING,
            }
        )
        self.stdout.write(self.style.SUCCESS("[OK] Pending Pharmacy Owner: owner_a / OwnerPass123! (Al-Rehman Medicose)"))

        # 4. Pharmacy Employee under Shaheen Chemist
        emp_user, created = User.objects.get_or_create(
            username='cashier_ali',
            defaults={
                'email': 'ali@shaheen.com',
                'role': UserRole.PHARMACY_EMPLOYEE,
                'first_name': 'Ali',
                'last_name': 'Ahmad',
                'phone_number': '+923003333333',
                'city': 'Mianwali',
            }
        )
        emp_user.set_password('CashierPass123!')
        emp_user.role = UserRole.PHARMACY_EMPLOYEE
        emp_user.save()

        emp_profile, ep_created = PharmacyEmployee.objects.get_or_create(
            user=emp_user,
            defaults={
                'pharmacy': pharmacy_b,
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': False,  # Restricted from financial reports
                'can_manage_orders': True,
            }
        )
        self.stdout.write(self.style.SUCCESS("[OK] Pharmacy Employee: cashier_ali / CashierPass123! (Staff @ Shaheen Chemist)"))

        # 5. Customer
        customer, created = User.objects.get_or_create(
            username='regular_customer',
            defaults={
                'email': 'customer@example.com',
                'role': UserRole.CUSTOMER,
                'first_name': 'Hamza',
                'last_name': 'Khan',
                'phone_number': '+923001112222',
                'city': 'Mianwali',
                'address': 'PAF Colony, House 42',
            }
        )
        customer.set_password('CustomerPass123!')
        customer.role = UserRole.CUSTOMER
        customer.save()
        self.stdout.write(self.style.SUCCESS("[OK] Customer: regular_customer / CustomerPass123!"))

        self.stdout.write(self.style.SUCCESS("\nAll demo data seeded successfully!"))
