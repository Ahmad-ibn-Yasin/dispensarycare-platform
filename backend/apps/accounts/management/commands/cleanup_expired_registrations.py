from django.core.management.base import BaseCommand
from accounts.models import PendingRegistration


class Command(BaseCommand):
    help = 'Safely removes expired PendingRegistration attempts (24h+) and unlinked expired EmailOTPs without touching verified User accounts.'

    def handle(self, *args, **options):
        deleted_pending, deleted_otps = PendingRegistration.cleanup_expired()
        self.stdout.write(
            self.style.SUCCESS(
                f"Cleanup complete: deleted {deleted_pending} expired pending registration(s) and {deleted_otps} expired unlinked OTP(s)."
            )
        )
