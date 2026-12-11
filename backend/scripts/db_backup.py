"""
Create a compressed, verified Django database backup snapshot.
Uses the active configured database (Supabase PostgreSQL in production/CI or local DB).
Never prints database credentials or secret values.
"""
import argparse
import gzip
import os
import sys
from datetime import datetime, timezone
from io import StringIO
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "dispensarycare.settings")

import django  # noqa: E402

django.setup()

from django.core.management import call_command  # noqa: E402
from django.db import connection  # noqa: E402


def create_backup(output_path: Path | None = None) -> Path:
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")

    if output_path is None:
        backups_dir = BASE_DIR.parent / "backups"
        backups_dir.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%SZ")
        output_path = backups_dir / f"dispensarycare_backup_{stamp}.json.gz"
    else:
        output_path.parent.mkdir(parents=True, exist_ok=True)

    buf = StringIO()
    call_command(
        "dumpdata",
        "--natural-foreign",
        "--natural-primary",
        "--exclude",
        "contenttypes",
        "--exclude",
        "auth.permission",
        "--exclude",
        "sessions.session",
        "--exclude",
        "admin.logentry",
        stdout=buf,
    )

    payload = buf.getvalue().encode("utf-8")
    with gzip.open(output_path, "wb", compresslevel=6) as gz:
        gz.write(payload)

    return output_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Backup DispensaryCare database snapshot.")
    parser.add_argument("--output", type=Path, default=None, help="Output .json.gz file path")
    args = parser.parse_args()

    out = create_backup(args.output)
    size_kb = out.stat().st_size / 1024.0
    print(f"Backup created: {out} ({size_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
